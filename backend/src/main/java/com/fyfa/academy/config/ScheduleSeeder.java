package com.fyfa.academy.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fyfa.academy.dto.request.WorkShiftRequest;
import com.fyfa.academy.model.Facility;
import com.fyfa.academy.model.WorkShift;
import com.fyfa.academy.repository.FacilityRepository;
import com.fyfa.academy.repository.WorkShiftRepository;
import com.fyfa.academy.service.WorkShiftService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.time.DayOfWeek;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Nhập lịch dạy có sẵn (resources/seed/lich-tap-fyfa.json, lấy từ poster tuyển sinh) khi khởi động:
 * - Cơ sở: thêm những cơ sở CHƯA có (so theo tên). Cơ sở nhập tự động mà chưa ai sửa thì cập nhật địa chỉ và link bản đồ; đã sửa thì giữ nguyên.
 * - Ca dạy: chỉ nhập khi chưa có ca dạy hằng tuần nào, nên không bao giờ ghi đè lịch bạn đã sửa.
 */
@Slf4j
@Component
@Order(20)
@RequiredArgsConstructor
public class ScheduleSeeder implements CommandLineRunner {

    private static final String SEED_FILE = "seed/lich-tap-fyfa.json";
    private static final String AUTO = "Nhập tự động";

    private final ObjectMapper objectMapper;
    private final FacilityRepository facilityRepository;
    private final WorkShiftRepository workShiftRepository;
    private final WorkShiftService workShiftService;

    @Override
    public void run(String... args) throws Exception {
        ClassPathResource res = new ClassPathResource(SEED_FILE);
        if (!res.exists()) return;

        JsonNode root;
        try (InputStream in = res.getInputStream()) {
            root = objectMapper.readTree(in);
        }

        int addedFacilities = 0;
        for (JsonNode f : root.path("facilities")) {
            String name = f.path("name").asText();
            if (name.isBlank()) continue;
            String address = f.path("address").asText(null);
            String mapUrl = f.path("mapUrl").asText(null);
            Facility existing = facilityRepository.findByNameIgnoreCase(name).orElse(null);
            if (existing != null) {
                if (AUTO.equals(existing.getUpdatedBy())
                        && !(Objects.equals(address, existing.getAddress()) && Objects.equals(mapUrl, existing.getMapUrl()))) {
                    existing.setAddress(address);
                    existing.setMapUrl(mapUrl);
                    facilityRepository.save(existing);
                }
                continue;
            }
            facilityRepository.save(Facility.builder()
                    .name(name)
                    .displayOrder(f.path("displayOrder").isInt() ? f.path("displayOrder").asInt() : null)
                    .address(address)
                    .mapUrl(mapUrl)
                    .contactName(f.path("manager").asText(null))
                    .pitchCount(1)
                    .status("ACTIVE")
                    .note("Nhập từ poster tuyển sinh. Cần bổ sung quản lý sân và số sân.")
                    .updatedBy(AUTO)
                    .build());
            addedFacilities++;
        }

        int addedShifts = 0;
        if (workShiftRepository.countByDayOfWeekNotNull() == 0) {
            List<WorkShift> shifts = new ArrayList<>();
            for (JsonNode s : root.path("shifts")) {
                List<WorkShiftRequest.CoachItem> coaches = new ArrayList<>();
                for (JsonNode c : s.path("coaches")) {
                    WorkShiftRequest.CoachItem item = new WorkShiftRequest.CoachItem();
                    item.setName(c.path("name").asText());
                    item.setNote(c.path("note").asText(null));
                    coaches.add(item);
                }
                shifts.add(WorkShift.builder()
                        .facilityName(s.path("facility").asText())
                        .dayOfWeek(DayOfWeek.valueOf(s.path("day").asText()))
                        .startTime(s.path("start").asText())
                        .endTime(s.path("end").asText())
                        .coaches(workShiftService.toCoaches(coaches))
                        .createdBy(AUTO)
                        .build());
            }
            workShiftRepository.saveAll(shifts);
            addedShifts = shifts.size();
        }

        if (addedFacilities > 0 || addedShifts > 0) {
            log.info("Đã nhập lịch dạy có sẵn: {} cơ sở, {} ca dạy", addedFacilities, addedShifts);
        }
    }
}
