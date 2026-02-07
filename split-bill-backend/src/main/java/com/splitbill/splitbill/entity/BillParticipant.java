package com.splitbill.splitbill.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "bill_participants")
@Getter
@Setter
@NoArgsConstructor
public class BillParticipant {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "participant_name", nullable = false)
    private String name;

    @Column(name = "amount")
    private BigDecimal amount;


    @Lob
    @Column(name = "image_data", columnDefinition = "LONGTEXT")
    private String imageData;


    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bill_id")
    private Bill bill;


    public BillParticipant(String name, BigDecimal amount, String imageData) {
        this.name = name;
        this.amount = amount;
        this.imageData = imageData;
    }
}
