package com.splitbill.splitbill.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * table bills
 * store all bills with code
 */
@Entity
@Table(name = "bills")
@Getter
@Setter
@NoArgsConstructor
public class Bill {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "public_code", nullable = false, unique = true)
    private String publicCode;

    @Column(name = "pass_code", nullable = false)
    private String passCode;

    @Column(name = "group_name")
    private String groupName;

    @Column(name = "currency")
    private String currency;

    // cascade = ALL: save all participants
    // orphanRemoval = true: update and remove
    @OneToMany(mappedBy = "bill", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<BillParticipant> participants = new ArrayList<>();

    @CreationTimestamp
    private LocalDateTime createdAt;

    @UpdateTimestamp
    private LocalDateTime updatedAt;


    public void addParticipant(BillParticipant participant) {
        participants.add(participant);
        participant.setBill(this);
    }

    public void clearParticipants() {
        participants.clear();
    }

    @PrePersist
    public void generateCode() {
        if (this.publicCode == null) {
            this.publicCode = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        }
    }
}
