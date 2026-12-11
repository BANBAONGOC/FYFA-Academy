package com.fyfa.academy.model;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

/** Ảnh sản phẩm, hiển thị CÔNG KHAI. Ảnh không còn sản phẩm nào dùng sẽ tự xóa sau một ngày. */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "product_images")
public class ProductImage {

    @Id
    private String id;

    private String contentType;

    private byte[] data;

    @CreatedDate
    private Instant createdAt;
}
