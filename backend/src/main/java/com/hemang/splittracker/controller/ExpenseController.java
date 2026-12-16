package com.hemang.splittracker.controller;

import com.hemang.splittracker.model.Expense;
import com.hemang.splittracker.model.Group;
import com.hemang.splittracker.model.SplitDetail;
import com.hemang.splittracker.repository.ExpenseRepository;
import com.hemang.splittracker.repository.GroupRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@RestController
@RequestMapping("/api/expenses")
@RequiredArgsConstructor
public class ExpenseController {

    private final ExpenseRepository expenseRepository;
    private final GroupRepository groupRepository;

    @PostMapping
    public ResponseEntity<Expense> addExpense(@RequestBody Expense expense) {
        if (expense.getCreatedAt() == null) {
            expense.setCreatedAt(LocalDateTime.now());
        }
        calculateSplits(expense);
        Expense saved = expenseRepository.save(expense);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Expense> updateExpense(@PathVariable String id, @RequestBody Expense updatedExpense) {
        Optional<Expense> existingOpt = expenseRepository.findById(id);
        if (existingOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        Expense existing = existingOpt.get();
        existing.setDescription(updatedExpense.getDescription());
        existing.setTotalAmount(updatedExpense.getTotalAmount());
        existing.setCategory(updatedExpense.getCategory());
        existing.setPaidByUserId(updatedExpense.getPaidByUserId());
        existing.setSplitType(updatedExpense.getSplitType());
        existing.setSplits(updatedExpense.getSplits());

        calculateSplits(existing);
        Expense saved = expenseRepository.save(existing);
        return ResponseEntity.ok(saved);
    }

    @GetMapping("/group/{groupId}")
    public ResponseEntity<List<Expense>> getExpensesByGroup(@PathVariable String groupId) {
        return ResponseEntity.ok(expenseRepository.findByGroupIdOrderByCreatedAtDesc(groupId));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteExpense(@PathVariable String id) {
        if (!expenseRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        expenseRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    private void calculateSplits(Expense expense) {
        if (expense.getTotalAmount() == null) {
            return;
        }

        // Auto-calculate EQUAL splits across all group members
        if ("EQUAL".equalsIgnoreCase(expense.getSplitType()) && expense.getGroupId() != null) {
            Optional<Group> groupOpt = groupRepository.findById(expense.getGroupId());
            if (groupOpt.isPresent() && !groupOpt.get().getMemberIds().isEmpty()) {
                List<String> members = groupOpt.get().getMemberIds();
                int count = members.size();
                BigDecimal baseShare = expense.getTotalAmount()
                        .divide(BigDecimal.valueOf(count), 2, RoundingMode.DOWN);
                BigDecimal remainder = expense.getTotalAmount()
                        .subtract(baseShare.multiply(BigDecimal.valueOf(count)));

                List<SplitDetail> calculatedSplits = new ArrayList<>();
                for (int i = 0; i < count; i++) {
                    BigDecimal share = (i == 0) ? baseShare.add(remainder) : baseShare;
                    calculatedSplits.add(new SplitDetail(members.get(i), share, null));
                }
                expense.setSplits(calculatedSplits);
            }
        }

        // Auto-calculate PERCENTAGE splits if percentage is provided without amountOwed
        if ("PERCENTAGE".equalsIgnoreCase(expense.getSplitType()) && expense.getSplits() != null) {
            for (SplitDetail split : expense.getSplits()) {
                if (split.getAmountOwed() == null && split.getPercentage() != null) {
                    BigDecimal owed = expense.getTotalAmount()
                            .multiply(split.getPercentage())
                            .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    split.setAmountOwed(owed);
                }
            }
        }
    }
}