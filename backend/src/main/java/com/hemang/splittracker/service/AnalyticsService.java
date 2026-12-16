package com.hemang.splittracker.service;

import com.hemang.splittracker.dto.MonthlyAnalyticsDTO;
import com.hemang.splittracker.model.Expense;
import com.hemang.splittracker.repository.ExpenseRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.format.DateTimeFormatter;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AnalyticsService {

    private final ExpenseRepository expenseRepository;
    private static final DateTimeFormatter MONTH_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM");

    public List<MonthlyAnalyticsDTO> getMonthlyAnalytics(String groupId) {
        List<Expense> expenses = expenseRepository.findByGroupId(groupId);

        Map<String, List<Expense>> groupedByMonth = expenses.stream()
                .filter(e -> e.getCreatedAt() != null && e.getTotalAmount() != null)
                .collect(Collectors.groupingBy(
                        e -> e.getCreatedAt().format(MONTH_FORMATTER),
                        TreeMap::new,
                        Collectors.toList()
                ));

        return groupedByMonth.entrySet().stream()
                .map(entry -> {
                    String month = entry.getKey();
                    List<Expense> monthExpenses = entry.getValue();

                    BigDecimal totalSpent = monthExpenses.stream()
                            .map(Expense::getTotalAmount)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);

                    Map<String, BigDecimal> categoryBreakdown = new HashMap<>();
                    for (Expense exp : monthExpenses) {
                        String category = (exp.getCategory() == null || exp.getCategory().isBlank())
                                ? "Uncategorized"
                                : exp.getCategory();
                        categoryBreakdown.merge(category, exp.getTotalAmount(), BigDecimal::add);
                    }

                    return new MonthlyAnalyticsDTO(month, totalSpent, categoryBreakdown);
                })
                .sorted(Comparator.comparing(MonthlyAnalyticsDTO::getMonth))
                .collect(Collectors.toList());
    }
}