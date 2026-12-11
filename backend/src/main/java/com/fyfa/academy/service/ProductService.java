package com.fyfa.academy.service;

import com.fyfa.academy.dto.request.ProductRequest;
import com.fyfa.academy.model.Product;
import com.fyfa.academy.model.ProductImage;
import com.fyfa.academy.model.User;
import com.fyfa.academy.repository.ProductImageRepository;
import com.fyfa.academy.repository.ProductRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Sản phẩm của Cửa hàng. Khách xem sản phẩm đang bán; chỉ ADMIN thêm, sửa, xóa (chặn trong SecurityConfig). */
@Service
@RequiredArgsConstructor
public class ProductService {

    private static final long MAX_BYTES = 5L * 1024 * 1024;
    private static final int MAX_IMAGES = 2000;
    private static final Sort ORDER = Sort.by("featured").descending().and(Sort.by("createdAt").descending());

    private final ProductRepository repository;
    private final ProductImageRepository imageRepository;
    private final MongoTemplate mongoTemplate;

    /** Sản phẩm đang bán, cho trang chủ */
    public List<Product> listActive() {
        return repository.findByActiveTrue(ORDER);
    }

    /** Mọi sản phẩm, cho trang quản lý */
    public List<Product> listAll() {
        return repository.findAll(ORDER);
    }

    public Product get(String id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy sản phẩm"));
    }

    public Product create(User actor, ProductRequest req) {
        Product p = new Product();
        apply(p, req, actor);
        Product saved = repository.save(p);
        removeUnusedImages();
        return saved;
    }

    public Product update(User actor, String id, ProductRequest req) {
        Product p = get(id);
        apply(p, req, actor);
        Product saved = repository.save(p);
        removeUnusedImages();
        return saved;
    }

    /** Xóa hẳn sản phẩm. Đơn hàng cũ vẫn giữ tên, giá, size đã lưu trong đơn. */
    public void delete(String id) {
        repository.delete(get(id));
        removeUnusedImages();
    }

    public String addImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chưa chọn ảnh");
        }
        if (file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mỗi ảnh tối đa 5MB");
        }
        if (imageRepository.count() >= MAX_IMAGES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Cửa hàng đã có quá nhiều ảnh, hãy xóa bớt sản phẩm cũ");
        }
        byte[] data;
        try {
            data = file.getBytes();
        } catch (IOException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Không đọc được ảnh");
        }
        String type = HomePhotoService.sniffImageType(data);
        if (type == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Chỉ nhận ảnh JPG, PNG hoặc WEBP");
        }
        return imageRepository.save(ProductImage.builder().contentType(type).data(data).build()).getId();
    }

    public ProductImage getImage(String id) {
        return imageRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy ảnh"));
    }

    private void apply(Product p, ProductRequest req, User actor) {
        if (req.getSalePrice() > 0 && req.getSalePrice() >= req.getPrice()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Giá khuyến mãi phải thấp hơn giá gốc");
        }
        List<Product.Variant> variants = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        for (ProductRequest.VariantItem v : req.getVariants()) {
            String size = v.getSize() == null ? "" : v.getSize().trim();
            if (!seen.add(size.toLowerCase())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        size.isEmpty() ? "Chỉ được có một dòng không ghi size" : "Size \"" + size + "\" bị trùng");
            }
            variants.add(new Product.Variant(size, v.getStock()));
        }
        if (variants.size() > 1 && seen.contains("")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Sản phẩm có nhiều size thì dòng nào cũng phải ghi tên size");
        }
        List<String> images = req.getImageIds() == null ? List.of()
                : req.getImageIds().stream().filter(x -> x != null && !x.isBlank()).distinct().toList();
        for (String imageId : images) {
            if (!imageRepository.existsById(imageId)) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Có ảnh chưa tải lên xong, hãy thử lại");
            }
        }
        p.setName(req.getName().trim());
        p.setCategory(req.getCategory() == null ? "OTHER" : req.getCategory());
        p.setDescription(req.getDescription() == null || req.getDescription().isBlank() ? null : req.getDescription().trim());
        p.setPrice(req.getPrice());
        p.setSalePrice(req.getSalePrice());
        p.setImageIds(new ArrayList<>(images));
        p.setVariants(variants);
        p.setAgeGroups(req.getAgeGroups() == null ? new ArrayList<>() : new ArrayList<>(req.getAgeGroups().stream().distinct().toList()));
        p.setActive(req.isActive());
        p.setFeatured(req.isFeatured());
        p.setUpdatedBy(actor.getFullName());
    }

    /** Xóa ảnh không sản phẩm nào dùng. Chừa ảnh mới tải trong một ngày, vì có thể Admin đang soạn dở. */
    private void removeUnusedImages() {
        Set<String> used = new HashSet<>();
        repository.findAll().forEach(p -> used.addAll(p.getImageIds()));
        mongoTemplate.remove(Query.query(Criteria.where("id").nin(used)
                .and("createdAt").lt(Instant.now().minus(Duration.ofDays(1)))), ProductImage.class);
    }
}
