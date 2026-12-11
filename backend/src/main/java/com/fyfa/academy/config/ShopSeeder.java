package com.fyfa.academy.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fyfa.academy.model.Product;
import com.fyfa.academy.model.ProductImage;
import com.fyfa.academy.model.ShopSettings;
import com.fyfa.academy.repository.ProductImageRepository;
import com.fyfa.academy.repository.ProductRepository;
import com.fyfa.academy.repository.ShopSettingsRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Map;

/**
 * Nạp sản phẩm mẫu cho Cửa hàng (resources/seed/cua-hang/san-pham.json + ảnh cùng thư mục) khi khởi động.
 * - Chỉ nạp khi cửa hàng CHƯA có sản phẩm nào, nên không bao giờ ghi đè hay thêm trùng sản phẩm Admin đã tạo.
 *   Muốn bỏ mẫu: xóa hoặc ẩn từng sản phẩm ở trang Cửa hàng → Sản phẩm.
 * - Cài đặt bán hàng chưa từng lưu thì bật "Mở bán" để mục Cửa hàng hiện ngay trên trang chủ.
 */
@Slf4j
@Component
@Order(30)
@RequiredArgsConstructor
public class ShopSeeder implements CommandLineRunner {

    private static final String DIR = "seed/cua-hang/";
    private static final String AUTO = "Nhập tự động";

    private final ObjectMapper objectMapper;
    private final ProductRepository productRepository;
    private final ProductImageRepository imageRepository;
    private final ShopSettingsRepository settingsRepository;

    @Override
    public void run(String... args) throws Exception {
        ClassPathResource res = new ClassPathResource(DIR + "san-pham.json");
        if (!res.exists()) return;

        JsonNode root;
        try (InputStream in = res.getInputStream()) {
            root = objectMapper.readTree(in);
        }
        if (productRepository.count() > 0) {
            fillAgeGroups(root);
            return;
        }

        int added = 0;
        for (JsonNode p : root.path("products")) {
            List<String> imageIds = new ArrayList<>();
            for (JsonNode img : p.path("images")) {
                ClassPathResource file = new ClassPathResource(DIR + img.asText());
                if (!file.exists()) continue;
                byte[] data;
                try (InputStream in = file.getInputStream()) {
                    data = in.readAllBytes();
                }
                String type = img.asText().endsWith(".png") ? "image/png" : "image/jpeg";
                imageIds.add(imageRepository.save(ProductImage.builder().contentType(type).data(data).build()).getId());
            }
            List<Product.Variant> variants = new ArrayList<>();
            Iterator<Map.Entry<String, JsonNode>> it = p.path("variants").fields();
            while (it.hasNext()) {
                Map.Entry<String, JsonNode> v = it.next();
                variants.add(new Product.Variant(v.getKey().trim(), v.getValue().asInt(0)));
            }
            if (variants.isEmpty()) variants.add(new Product.Variant("", 0));
            productRepository.save(Product.builder()
                    .name(p.path("name").asText())
                    .category(p.path("category").asText("OTHER"))
                    .description(p.path("description").asText(null))
                    .price(p.path("price").asLong())
                    .salePrice(p.path("salePrice").asLong(0))
                    .imageIds(imageIds)
                    .variants(variants)
                    .ageGroups(ages(p))
                    .active(true)
                    .featured(p.path("featured").asBoolean(false))
                    .updatedBy(AUTO)
                    .build());
            added++;
        }

        if (added > 0 && !settingsRepository.existsById(ShopSettings.MAIN_ID)) {
            settingsRepository.save(ShopSettings.builder()
                    .id(ShopSettings.MAIN_ID)
                    .enabled(true)
                    .allowShipping(false)
                    .updatedBy(AUTO)
                    .build());
        }
        log.info("Cửa hàng: đã nạp {} sản phẩm mẫu", added);
    }

    private static List<String> ages(JsonNode p) {
        List<String> out = new ArrayList<>();
        p.path("ageGroups").forEach(a -> out.add(a.asText()));
        return out;
    }

    /** Sản phẩm mẫu nạp từ bản trước chưa có lứa tuổi: điền theo file mẫu (chỉ sản phẩm nhập tự động, chưa ai sửa) */
    private void fillAgeGroups(JsonNode root) {
        for (JsonNode p : root.path("products")) {
            List<String> ages = ages(p);
            if (ages.isEmpty()) continue;
            String name = p.path("name").asText();
            productRepository.findAll().stream()
                    .filter(x -> AUTO.equals(x.getUpdatedBy()) && name.equals(x.getName()) && (x.getAgeGroups() == null || x.getAgeGroups().isEmpty()))
                    .forEach(x -> {
                        x.setAgeGroups(new ArrayList<>(ages));
                        productRepository.save(x);
                    });
        }
    }
}
