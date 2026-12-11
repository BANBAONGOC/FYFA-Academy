package com.fyfa.academy.service;

import com.fyfa.academy.dto.request.OrderStatusRequest;
import com.fyfa.academy.dto.request.ShopOrderRequest;
import com.fyfa.academy.model.Product;
import com.fyfa.academy.model.ShopOrder;
import com.fyfa.academy.model.ShopSettings;
import com.fyfa.academy.model.User;
import com.fyfa.academy.repository.FacilityRepository;
import com.fyfa.academy.repository.ProductRepository;
import com.fyfa.academy.repository.ShopOrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Đơn hàng của Cửa hàng.
 * - Khách xem cửa hàng không cần đăng nhập, nhưng phải đăng nhập và khai đủ họ tên, số điện thoại, địa chỉ trong Tài khoản mới đặt được.
 * - Giá và tồn kho do máy chủ kiểm tra, hàng được giữ (trừ kho) ngay khi đặt.
 * - Hủy đơn thì trả hàng về kho. Đơn đã thanh toán tự ghi một khoản thu "Bán hàng" vào Thu chi.
 */
@Service
@RequiredArgsConstructor
public class ShopOrderService {

    public static final String REF_TYPE = "SHOP_ORDER";
    public static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    /** Số lần đặt đơn / tra cứu tối đa mỗi giờ từ một địa chỉ IP, chặn gửi rác */
    private static final int MAX_ACTIONS_PER_HOUR = 30;
    private static final int MAX_PER_DAY_PER_USER = 10;
    private static final String CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final DateTimeFormatter CODE_DATE = DateTimeFormatter.ofPattern("yyMMdd");
    private static final Sort NEWEST = Sort.by("createdAt").descending();
    private static final Set<String> FINAL = Set.of("COMPLETED", "CANCELLED");

    private final ShopOrderRepository repository;
    private final ProductRepository productRepository;
    private final FacilityRepository facilityRepository;
    private final ShopSettingsService settingsService;
    private final TransactionService transactionService;
    private final MongoTemplate mongoTemplate;

    private final SecureRandom random = new SecureRandom();
    private final Map<String, Deque<Instant>> recentByIp = new ConcurrentHashMap<>();

    // ===================== Khách =====================

    public ShopOrder place(User buyer, ShopOrderRequest req, String ip) {
        ShopSettings settings = settingsService.get();
        if (!settings.isEnabled()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cửa hàng đang tạm nghỉ, bạn vui lòng quay lại sau");
        }
        if (!AccountService.canBuy(buyer)) {
            throw new ResponseStatusException(HttpStatus.PRECONDITION_REQUIRED,
                    "Bạn cần khai báo đủ họ tên, số điện thoại và địa chỉ trong Tài khoản trước khi mua hàng");
        }
        checkRate(ip);
        if (repository.countByUserIdAndCreatedAtAfter(buyer.getId(), Instant.now().minus(Duration.ofDays(1))) >= MAX_PER_DAY_PER_USER) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Bạn đã đặt nhiều đơn hôm nay. Vui lòng gọi hotline để được hỗ trợ.");
        }

        // Cách nhận hàng
        String delivery = req.getDelivery() == null ? "PICKUP" : req.getDelivery();
        String facility = null;
        if ("SHIP".equals(delivery)) {
            if (!settings.isAllowShipping()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trung tâm chưa nhận giao tận nơi, bạn vui lòng chọn nhận tại sân");
            }
        } else {
            facility = blank(req.getFacilityName());
            boolean hasFacilities = facilityRepository.count() > 0;
            if (hasFacilities && facility == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng chọn sân nhận hàng");
            }
            final String wanted = facility;
            if (wanted != null && facilityRepository.findAll().stream().noneMatch(f -> wanted.equals(f.getName()))) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sân nhận hàng không hợp lệ");
            }
        }

        // Cách thanh toán
        String payment = req.getPaymentMethod() == null ? "CASH" : req.getPaymentMethod();
        if ("TRANSFER".equals(payment) && !settings.hasBank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trung tâm chưa nhận chuyển khoản, bạn vui lòng chọn trả tiền mặt");
        }

        // Gộp các dòng trùng sản phẩm + size, tính giá theo máy chủ
        Map<String, ShopOrderRequest.Line> merged = new LinkedHashMap<>();
        for (ShopOrderRequest.Line line : req.getItems()) {
            String size = line.getSize() == null ? "" : line.getSize().trim();
            String key = line.getProductId() + "|" + size;
            ShopOrderRequest.Line m = merged.get(key);
            if (m == null) {
                ShopOrderRequest.Line copy = new ShopOrderRequest.Line();
                copy.setProductId(line.getProductId());
                copy.setSize(size);
                copy.setQuantity(line.getQuantity());
                merged.put(key, copy);
            } else {
                m.setQuantity(m.getQuantity() + line.getQuantity());
            }
        }
        List<ShopOrder.Item> items = new ArrayList<>();
        long subtotal = 0;
        for (ShopOrderRequest.Line line : merged.values()) {
            Product p = productRepository.findById(line.getProductId()).filter(Product::isActive)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có sản phẩm trong giỏ đã ngừng bán. Bạn vui lòng tải lại trang."));
            Product.Variant v = p.getVariants().stream().filter(x -> x.getSize().equals(line.getSize())).findFirst()
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.BAD_REQUEST, "\"" + p.getName() + "\" không còn size " + line.getSize()));
            if (v.getStock() < line.getQuantity()) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, outOfStock(p, v));
            }
            long price = p.effectivePrice();
            items.add(new ShopOrder.Item(p.getId(), p.getName(), v.getSize(), p.getImageIds().isEmpty() ? null : p.getImageIds().get(0), price, line.getQuantity()));
            subtotal += price * line.getQuantity();
        }
        long shipping = "SHIP".equals(delivery)
                && !(settings.getFreeShipFrom() > 0 && subtotal >= settings.getFreeShipFrom()) ? settings.getShippingFee() : 0;

        // Giữ hàng: trừ kho từng dòng; dòng nào hết hàng thì trả lại các dòng đã trừ
        List<ShopOrder.Item> reserved = new ArrayList<>();
        for (ShopOrder.Item it : items) {
            if (!changeStock(it.getProductId(), it.getSize(), -it.getQuantity())) {
                reserved.forEach(r -> changeStock(r.getProductId(), r.getSize(), r.getQuantity()));
                Product p = productRepository.findById(it.getProductId()).orElse(null);
                throw new ResponseStatusException(HttpStatus.CONFLICT, p == null ? "Sản phẩm vừa hết hàng"
                        : outOfStock(p, p.getVariants().stream().filter(x -> x.getSize().equals(it.getSize())).findFirst().orElse(new Product.Variant(it.getSize(), 0))));
            }
            reserved.add(it);
        }

        ShopOrder order = ShopOrder.builder()
                .code(newCode())
                .userId(buyer.getId())
                .customerName(buyer.getFullName().trim())
                .phone(buyer.getPhone())
                .email(buyer.getEmail())
                .delivery(delivery)
                .facilityName(facility)
                .address(buyer.getAddress())
                .note(blank(req.getNote()))
                .items(items)
                .subtotal(subtotal)
                .shippingFee(shipping)
                .total(subtotal + shipping)
                .paymentMethod(payment)
                .status("NEW")
                .paid(false)
                .build();
        try {
            return repository.save(order);
        } catch (RuntimeException e) {
            reserved.forEach(r -> changeStock(r.getProductId(), r.getSize(), r.getQuantity()));
            throw e;
        }
    }

    /** Đơn của chính người đang đăng nhập, mới nhất trước */
    public List<ShopOrder> listMine(User user) {
        return repository.findByUserId(user.getId(), NEWEST);
    }

    // ===================== Quản lý (ADMIN) =====================

    /** Đơn trong tháng (mặc định tháng này), lọc theo trạng thái và từ khóa (mã đơn, tên, SĐT) */
    public List<ShopOrder> list(YearMonth month, String status, String keyword) {
        YearMonth m = month == null ? YearMonth.now(ZONE) : month;
        Instant from = m.atDay(1).atStartOfDay(ZONE).toInstant();
        Instant to = m.plusMonths(1).atDay(1).atStartOfDay(ZONE).toInstant();
        String kw = keyword == null ? "" : keyword.trim().toLowerCase(Locale.ROOT);
        return repository.findByCreatedAtGreaterThanEqualAndCreatedAtLessThan(from, to, NEWEST).stream()
                .filter(o -> status == null || status.isBlank() || status.equals(o.getStatus()))
                .filter(o -> kw.isEmpty() || o.getCode().toLowerCase(Locale.ROOT).contains(kw)
                        || o.getCustomerName().toLowerCase(Locale.ROOT).contains(kw) || o.getPhone().contains(kw))
                .toList();
    }

    /** Số đơn chờ xử lý (mọi tháng) và doanh thu đã thu trong tháng */
    public Map<String, Object> summary(YearMonth month) {
        List<ShopOrder> inMonth = list(month, null, null);
        long revenue = inMonth.stream().filter(ShopOrder::isPaid).mapToLong(ShopOrder::getTotal).sum();
        long unpaid = inMonth.stream().filter(o -> !o.isPaid() && !"CANCELLED".equals(o.getStatus())).mapToLong(ShopOrder::getTotal).sum();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("newCount", repository.countByStatus("NEW"));
        out.put("confirmedCount", repository.countByStatus("CONFIRMED"));
        out.put("deliveringCount", repository.countByStatus("DELIVERING"));
        out.put("orderCount", inMonth.stream().filter(o -> !"CANCELLED".equals(o.getStatus())).count());
        out.put("revenue", revenue);
        out.put("unpaid", unpaid);
        return out;
    }

    public ShopOrder get(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đơn hàng"));
    }

    /** Đổi trạng thái. Hoàn thành đơn chưa thu tiền = thu theo cách khách chọn. Hủy đơn = trả hàng về kho. */
    public ShopOrder updateStatus(User actor, String id, OrderStatusRequest req) {
        ShopOrder o = get(id);
        if (req.getAdminNote() != null) o.setAdminNote(blank(req.getAdminNote()));
        String next = req.getStatus();
        if (next != null && !next.equals(o.getStatus())) {
            if (FINAL.contains(o.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "COMPLETED".equals(o.getStatus())
                        ? "Đơn đã hoàn thành, không đổi trạng thái được nữa"
                        : "Đơn đã hủy, không mở lại được. Hãy tạo đơn mới nếu khách vẫn muốn mua.");
            }
            if ("CANCELLED".equals(next)) {
                if (o.isPaid()) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đơn đã thu tiền. Hãy hoàn tiền cho khách và bấm \"Chưa thu tiền\" trước khi hủy.");
                }
                o.getItems().forEach(it -> changeStock(it.getProductId(), it.getSize(), it.getQuantity()));
                o.setCancelledAt(Instant.now());
            }
            if ("COMPLETED".equals(next) && !o.isPaid()) {
                markPaid(o, o.getPaymentMethod(), actor);
            }
            o.setStatus(next);
        }
        o.setHandledBy(actor.getFullName());
        return repository.save(o);
    }

    public ShopOrder setPaid(User actor, String id, boolean paid, String method) {
        ShopOrder o = get(id);
        if ("CANCELLED".equals(o.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đơn đã hủy");
        }
        if (paid) {
            markPaid(o, method == null || method.isBlank() ? o.getPaymentMethod() : method, actor);
            if ("NEW".equals(o.getStatus())) o.setStatus("CONFIRMED");
        } else {
            if ("COMPLETED".equals(o.getStatus())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Đơn đã hoàn thành, không bỏ trạng thái đã thu tiền được");
            }
            o.setPaid(false);
            o.setPaidAt(null);
            o.setPaidMethod(null);
            transactionService.removeForRef(REF_TYPE, o.getId());
        }
        o.setHandledBy(actor.getFullName());
        return repository.save(o);
    }

    private void markPaid(ShopOrder o, String method, User actor) {
        o.setPaid(true);
        o.setPaidAt(Instant.now());
        o.setPaidMethod(method);
        transactionService.upsertForRef(REF_TYPE, o.getId(), "INCOME", "SHOP", o.getTotal(), LocalDate.now(ZONE),
                "Đơn hàng " + o.getCode() + " – " + o.getCustomerName(), method, actor.getFullName());
    }

    // ===================== Nội bộ =====================

    /** Cộng / trừ kho một size. Trừ kho chỉ thành công khi còn đủ hàng (một lệnh, không bị bán quá khi hai khách đặt cùng lúc). */
    private boolean changeStock(String productId, String size, int delta) {
        Criteria match = Criteria.where("size").is(size);
        if (delta < 0) match = match.and("stock").gte(-delta);
        Query q = Query.query(Criteria.where("id").is(productId).and("variants").elemMatch(match));
        Update u = new Update().inc("variants.$.stock", delta).inc("soldCount", -delta);
        return mongoTemplate.updateFirst(q, u, Product.class).getModifiedCount() > 0;
    }

    private static String outOfStock(Product p, Product.Variant v) {
        String name = p.getName() + (v.getSize().isEmpty() ? "" : " (size " + v.getSize() + ")");
        return v.getStock() <= 0 ? name + " vừa hết hàng" : name + " chỉ còn " + v.getStock() + " cái";
    }

    private String newCode() {
        String day = LocalDate.now(ZONE).format(CODE_DATE);
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder("FY").append(day).append('-');
            for (int i = 0; i < 4; i++) sb.append(CODE_CHARS.charAt(random.nextInt(CODE_CHARS.length())));
            String code = sb.toString();
            if (!repository.existsByCode(code)) return code;
        }
        throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Hệ thống đang bận, bạn vui lòng thử lại");
    }

    private void checkRate(String ip) {
        Instant hourAgo = Instant.now().minus(Duration.ofHours(1));
        if (recentByIp.size() > 5000) recentByIp.values().removeIf(q -> q.isEmpty() || q.peekLast().isBefore(hourAgo));
        recentByIp.compute(ip == null ? "?" : ip, (k, old) -> {
            Deque<Instant> q = old == null ? new ArrayDeque<>() : old;
            while (!q.isEmpty() && q.peekFirst().isBefore(hourAgo)) q.pollFirst();
            if (q.size() >= MAX_ACTIONS_PER_HOUR) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Bạn thao tác quá nhiều lần. Vui lòng thử lại sau một giờ.");
            }
            q.addLast(Instant.now());
            return q;
        });
    }

    private static String blank(String v) {
        return v == null || v.isBlank() ? null : v.trim();
    }
}
