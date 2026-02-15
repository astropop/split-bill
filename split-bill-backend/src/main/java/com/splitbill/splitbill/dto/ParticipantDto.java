package com.splitbill.splitbill.dto;

import lombok.Data;
import lombok.NonNull;

import java.math.BigDecimal;

@Data
public class ParticipantDto {
    private String name;
    private BigDecimal amount;
    private String imageData;
}
