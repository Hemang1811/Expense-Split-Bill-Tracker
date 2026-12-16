package com.hemang.splittracker.service;

import com.hemang.splittracker.model.Expense;
import com.hemang.splittracker.model.User;
import com.hemang.splittracker.repository.ExpenseRepository;
import com.hemang.splittracker.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CsvExportService {

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm");

    public String exportGroupExpensesToCsv(String groupId) {
        List<Expense> expenses = expenseRepository.findByGroupIdOrderByCreatedAtDesc(groupId);
        Map<String, String> userNames = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, User::getName, (a, b) -> a));

        StringBuilder csv = new StringBuilder();
        csv.append("Date,Description,Category,Total Amount,Paid By,Split Type\n");

        for (Expense expense : expenses) {
            String date = expense.getCreatedAt() != null
                    ? expense.getCreatedAt().format(DATE_FORMATTER)
                    : "";
            String description = escapeCsv(expense.getDescription());
            String category = escapeCsv(expense.getCategory());
            String amount = expense.getTotalAmount() != null
                    ? expense.getTotalAmount().toPlainString()
                    : "0.00";
            String paidBy = escapeCsv(userNames.getOrDefault(expense.getPaidByUserId(), expense.getPaidByUserId()));
            String splitType = escapeCsv(expense.getSplitType());

            csv.append(String.format("%s,%s,%s,%s,%s,%s\n",
                    date, description, category, amount, paidBy, splitType));
        }

        return csv.toString();
    }

    private String escapeCsv(String value) {
        if (value == null) {
            return "";
        }
        String escaped = value.replace("\"", "\"\"");
        if (escaped.contains(",") || escaped.contains("\"") || escaped.contains("\n")) {
            return "\"" + escaped + "\"";
        }
        return escaped;
    }
}