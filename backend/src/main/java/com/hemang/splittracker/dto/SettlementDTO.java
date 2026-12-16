package com.hemang.splittracker.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor

public class SettlementDTO {
    private String fromUserId;
    private String fromUserName;
    private String toUserId;
    private String toUserName;
    private BigDecimal amount;
}