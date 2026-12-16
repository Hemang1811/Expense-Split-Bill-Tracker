package com.hemang.splittracker.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor

public class MonthlyAnalyticsDTO {
    private String month;
    private BigDecimal totalSpent;
    private Map<String, BigDecimal> categoryBreakdown;
}