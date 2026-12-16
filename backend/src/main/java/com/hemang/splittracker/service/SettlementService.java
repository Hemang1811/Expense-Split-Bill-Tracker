package com.hemang.splittracker.service;

import com.hemang.splittracker.dto.SettlementDTO;
import com.hemang.splittracker.model.Expense;
import com.hemang.splittracker.model.SplitDetail;
import com.hemang.splittracker.model.User;
import com.hemang.splittracker.repository.ExpenseRepository;
import com.hemang.splittracker.repository.UserRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.AbstractMap;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class SettlementService {

    private final ExpenseRepository expenseRepository;
    private final UserRepository userRepository;

    public SettlementService(ExpenseRepository expenseRepository, UserRepository userRepository) {
        this.expenseRepository = expenseRepository;
        this.userRepository = userRepository;
    }

    public List<SettlementDTO> calculateSettlements(String groupId) {
        List<Expense> expenses = expenseRepository.findByGroupId(groupId);
        Map<String, BigDecimal> netBalances = new HashMap<>();

        for (Expense expense : expenses) {
            if (expense.getPaidByUserId() != null && expense.getTotalAmount() != null) {
                netBalances.merge(
                        expense.getPaidByUserId(),
                        expense.getTotalAmount(),
                        BigDecimal::add
                );
            }
            if (expense.getSplits() != null) {
                for (SplitDetail split : expense.getSplits()) {
                    if (split.getUserId() != null && split.getAmountOwed() != null) {
                        netBalances.merge(
                                split.getUserId(),
                                split.getAmountOwed().negate(),
                                BigDecimal::add
                        );
                    }
                }
            }
        }

        List<Map.Entry<String, BigDecimal>> debtors = new ArrayList<>();
        List<Map.Entry<String, BigDecimal>> creditors = new ArrayList<>();

        for (Map.Entry<String, BigDecimal> entry : netBalances.entrySet()) {
            BigDecimal balance = entry.getValue().setScale(2, RoundingMode.HALF_UP);
            if (balance.compareTo(new BigDecimal("-0.01")) < 0) {
                debtors.add(new AbstractMap.SimpleEntry<>(entry.getKey(), balance.abs()));
            } else if (balance.compareTo(new BigDecimal("0.01")) > 0) {
                creditors.add(new AbstractMap.SimpleEntry<>(entry.getKey(), balance));
            }
        }

        debtors.sort((a, b) -> b.getValue().compareTo(a.getValue()));
        creditors.sort((a, b) -> b.getValue().compareTo(a.getValue()));

        Map<String, String> userNames = userRepository.findAll().stream()
                .collect(Collectors.toMap(User::getId, User::getName, (a, b) -> a));

        List<SettlementDTO> settlements = new ArrayList<>();
        int i = 0;
        int j = 0;

        while (i < debtors.size() && j < creditors.size()) {
            String debtorId = debtors.get(i).getKey();
            BigDecimal debtAmount = debtors.get(i).getValue();

            String creditorId = creditors.get(j).getKey();
            BigDecimal creditAmount = creditors.get(j).getValue();

            BigDecimal settledAmount = debtAmount.min(creditAmount).setScale(2, RoundingMode.HALF_UP);

            if (settledAmount.compareTo(BigDecimal.ZERO) > 0) {
                settlements.add(new SettlementDTO(
                        debtorId,
                        userNames.getOrDefault(debtorId, "Unknown User"),
                        creditorId,
                        userNames.getOrDefault(creditorId, "Unknown User"),
                        settledAmount
                ));
            }

            BigDecimal remainingDebt = debtAmount.subtract(settledAmount);
            BigDecimal remainingCredit = creditAmount.subtract(settledAmount);

            if (remainingDebt.compareTo(new BigDecimal("0.01")) <= 0) {
                i++;
            } else {
                debtors.set(i, new AbstractMap.SimpleEntry<>(debtorId, remainingDebt));
            }

            if (remainingCredit.compareTo(new BigDecimal("0.01")) <= 0) {
                j++;
            } else {
                creditors.set(j, new AbstractMap.SimpleEntry<>(creditorId, remainingCredit));
            }
        }

        return settlements;
    }
}