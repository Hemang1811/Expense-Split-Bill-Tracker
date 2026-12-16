package com.hemang.splittracker.model;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "expenses")
public class Expense {
    @Id
    private String id;

    @Indexed
    private String groupId;

    private String description;
    private BigDecimal totalAmount;
    private String category;
    private String paidByUserId;
    private String splitType;
    private List<SplitDetail> splits = new ArrayList<>();
    private LocalDateTime createdAt = LocalDateTime.now();
}