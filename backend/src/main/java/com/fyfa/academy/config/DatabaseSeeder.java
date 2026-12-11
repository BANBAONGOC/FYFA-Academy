package com.fyfa.academy.config;

import com.fyfa.academy.model.CenterSettings;
import com.fyfa.academy.model.Equipment;
import com.fyfa.academy.model.Facility;
import com.fyfa.academy.repository.CenterSettingsRepository;
import com.fyfa.academy.repository.EquipmentRepository;
import com.fyfa.academy.repository.FacilityRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.index.Index;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Chuẩn bị database MongoDB khi khởi động backend:
 * 1. Tạo đủ các collection và index.
 * 2. Tạo bản ghi "Thông tin trung tâm" nếu chưa có.
 * 3. Tạo danh mục 14 loại đồ tập (số lượng 0) cho cơ sở đang hoạt động khi chưa có đồ tập nào.
 * Không tạo dữ liệu giả nào khác: mọi dữ liệu còn lại do người dùng nhập.
 */
@Slf4j
@Component
@Order(30)
@RequiredArgsConstructor
public class DatabaseSeeder implements CommandLineRunner {

    private final MongoTemplate mongoTemplate;
    private final EquipmentRepository equipmentRepository;
    private final FacilityRepository facilityRepository;
    private final CenterSettingsRepository centerSettingsRepository;

    private static final String[][] EQUIPMENT = {
            {"Nấm thấp", "CONE", "cái"}, {"Nấm trung bình", "CONE", "cái"}, {"Nấm cao", "CONE", "cái"},
            {"Cột chạy chiến thuật", "TRAINING", "cái"}, {"Bóng", "BALL", "quả"}, {"Bơm", "BALL", "cái"},
            {"Kim bơm", "BALL", "cái"}, {"Thang dây", "TRAINING", "bộ"}, {"Vòng", "TRAINING", "cái"},
            {"Rào thấp", "TRAINING", "cái"}, {"Rào cao", "TRAINING", "cái"}, {"Dù", "TRAINING", "cái"},
            {"Dây kháng lực", "TRAINING", "sợi"}, {"Dụng cụ y tế", "MEDICAL", "bộ"},
    };

    @Override
    public void run(String... args) {
        ensureCollectionsAndIndexes();
        ensureCenterSettings();
        seedEquipmentCatalog();
    }

    private void ensureCollectionsAndIndexes() {
        for (String c : List.of("users", "staff", "students", "facilities", "work_shifts", "equipment",
                "payments", "attendance", "feedbacks", "reviews", "center_settings", "transactions", "payrolls")) {
            if (!mongoTemplate.collectionExists(c)) {
                mongoTemplate.createCollection(c);
                log.info("Đã tạo collection: {}", c);
            }
        }
        index("users", new Index().on("username", Sort.Direction.ASC).unique().named("ux_username"));
        index("users", new Index().on("role", Sort.Direction.ASC).named("ix_role"));
        index("staff", new Index().on("position", Sort.Direction.ASC).named("ix_position"));
        index("students", new Index().on("className", Sort.Direction.ASC).named("ix_class"));
        index("students", new Index().on("status", Sort.Direction.ASC).named("ix_status"));
        index("facilities", new Index().on("name", Sort.Direction.ASC).unique().named("ux_name"));
        index("work_shifts", new Index().on("dayOfWeek", Sort.Direction.ASC).on("startTime", Sort.Direction.ASC).named("ix_day_time"));
        index("work_shifts", new Index().on("coaches.userId", Sort.Direction.ASC).named("ix_coach_user"));
        index("equipment", new Index().on("field", Sort.Direction.ASC).on("name", Sort.Direction.ASC).unique().named("ux_field_name"));
        // Không đặt unique: một học viên có thể đăng ký hoặc gia hạn nhiều khóa trong cùng một tháng
        index("payments", new Index().on("studentId", Sort.Direction.ASC).on("month", Sort.Direction.ASC).named("ix_student_month"));
        index("payments", new Index().on("month", Sort.Direction.ASC).on("status", Sort.Direction.ASC).named("ix_month_status"));
        index("attendance", new Index().on("studentId", Sort.Direction.ASC).on("date", Sort.Direction.ASC).unique().named("ux_student_date"));
        index("attendance", new Index().on("date", Sort.Direction.ASC).on("className", Sort.Direction.ASC).named("ix_date_class"));
        index("feedbacks", new Index().on("parentId", Sort.Direction.ASC).on("createdAt", Sort.Direction.DESC).named("ix_parent_created"));
        index("feedbacks", new Index().on("status", Sort.Direction.ASC).named("ix_status"));
        index("transactions", new Index().on("date", Sort.Direction.DESC).named("ix_date"));
        index("transactions", new Index().on("refType", Sort.Direction.ASC).on("refId", Sort.Direction.ASC).named("ix_ref"));
        index("payrolls", new Index().on("staffId", Sort.Direction.ASC).on("month", Sort.Direction.ASC).unique().named("ux_staff_month"));
        index("reviews", new Index().on("targetUserId", Sort.Direction.ASC).named("ix_target"));
    }

    private void index(String collection, Index idx) {
        try {
            mongoTemplate.indexOps(collection).ensureIndex(idx);
        } catch (Exception e) {
            log.warn("Không tạo được index {} cho {}: {}", idx.getIndexKeys(), collection, e.getMessage());
        }
    }

    private void ensureCenterSettings() {
        if (centerSettingsRepository.existsById(CenterSettings.MAIN_ID)) return;
        centerSettingsRepository.save(CenterSettings.builder()
                .id(CenterSettings.MAIN_ID)
                .name("FYFA - Fire Young Football Academy")
                .hotline("0828 894 868")
                .openingHours("Thứ 7 và chủ nhật hằng tuần")
                .updatedBy("Khởi tạo")
                .build());
        log.info("Đã tạo Thông tin trung tâm – hãy cập nhật ở mục Thông tin trung tâm");
    }

    private void seedEquipmentCatalog() {
        if (equipmentRepository.count() > 0) return;
        List<Facility> active = facilityRepository.findByStatus("ACTIVE", Sort.by("displayOrder"));
        if (active.isEmpty()) return;
        List<Equipment> list = new java.util.ArrayList<>();
        for (Facility f : active) {
            for (String[] e : EQUIPMENT) {
                list.add(Equipment.builder().field(f.getName()).name(e[0]).category(e[1]).unit(e[2])
                        .quantity(0).damagedQuantity(0).updatedBy("Khởi tạo").build());
            }
        }
        equipmentRepository.saveAll(list);
        log.info("Đã tạo danh mục đồ tập: {} dòng cho {} cơ sở (số lượng 0, cần nhập thực tế)", list.size(), active.size());
    }
}
