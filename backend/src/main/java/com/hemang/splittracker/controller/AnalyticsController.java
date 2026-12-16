package com.hemang.splittracker.controller;

import com.hemang.splittracker.dto.MonthlyAnalyticsDTO;
import com.hemang.splittracker.service.AnalyticsService;
import com.hemang.splittracker.service.CsvExportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final CsvExportService csvExportService;

    @GetMapping("/group/{groupId}/monthly")
    public ResponseEntity<List<MonthlyAnalyticsDTO>> getMonthlyAnalytics(@PathVariable String groupId) {
        return ResponseEntity.ok(analyticsService.getMonthlyAnalytics(groupId));
    }

    @GetMapping("/group/{groupId}/export/csv")
    public ResponseEntity<String> exportGroupCsv(@PathVariable String groupId) {
        String csvContent = csvExportService.exportGroupExpensesToCsv(groupId);
        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=splittracker-group-" + groupId + ".csv")
                .contentType(MediaType.parseMediaType("text/csv"))
                .body(csvContent);
    }
}