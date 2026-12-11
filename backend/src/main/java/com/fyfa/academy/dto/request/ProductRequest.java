package com.fyfa.academy.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.ArrayList;
import java.util.List;

@Data
public class ProductRequest {

    @NotBlank(message = "Vui lòng nhập tên sản phẩm")
    @Size(max = 120, message = "Tên tối đa 120 ký tự")
    private String name;

    @Pattern(regexp = "JERSEY|UNIFORM|SHOES|BALL|ACCESSORY|OTHER", message = "Loại sản phẩm không hợp lệ")
    private String category = "OTHER";

    @Size(max = 2000, message = "Mô tả tối đa 2000 ký tự")
    private String description;

    @Min(value = 1000, message = "Giá tối thiểu 1.000đ")
    @Max(value = 100_000_000L, message = "Giá quá lớn")
    private long price;

    @Min(value = 0, message = "Giá khuyến mãi không được âm")
    @Max(value = 100_000_000L, message = "Giá khuyến mãi quá lớn")
    private long salePrice;

    @Size(max = 8, message = "Tối đa 8 ảnh mỗi sản phẩm")
    private List<@Size(max = 64) String> imageIds = new ArrayList<>();

    @NotEmpty(message = "Cần ít nhất một size (hoặc một dòng số lượng)")
    @Size(max = 20, message = "Tối đa 20 size")
    private List<@Valid VariantItem> variants = new ArrayList<>();

    @Size(max = 4)
    private List<@Pattern(regexp = "U7|U10|U13|U15", message = "Lứa tuổi không hợp lệ") String> ageGroups = new ArrayList<>();

    private boolean active = true;

    private boolean featured;

    @Data
    public static class VariantItem {
        @Size(max = 20, message = "Tên size tối đa 20 ký tự")
        private String size;

        @Min(value = 0, message = "Số lượng không được âm")
        @Max(value = 100000, message = "Số lượng quá lớn")
        private int stock;
    }
}
