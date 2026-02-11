package com.splitbill.splitbill.repository;

import com.splitbill.splitbill.entity.Bill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface BillRepository extends JpaRepository<Bill, Long> {
    Optional<Bill> findByPublicCode(String publicCode);
    Optional<Bill> findByPublicCodeAndPassCode(String publicCode, String passCode);
    boolean existsByPublicCode(String publicCode);
    boolean existsByPublicCodeAndPassCode(String publicCode, String passCode);
}
