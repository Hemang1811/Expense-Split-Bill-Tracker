package com.hemang.splittracker.model;

import lombok.AllArgsConstructor;
import lombok.NoArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor

public class SplitDetail{
    private String userId;
    private BigDecimal amountOwed;
    private BigDecimal percentage;
}