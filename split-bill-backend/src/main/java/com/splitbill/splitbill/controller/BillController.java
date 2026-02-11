package com.splitbill.splitbill.controller;

import com.splitbill.splitbill.dto.BillDto;
import com.splitbill.splitbill.dto.BillResponseDto;
import com.splitbill.splitbill.service.BillService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/sbill")
@RequiredArgsConstructor
@Slf4j
@CrossOrigin(origins = "${spring.web.cors.allowed-origins}")
public class BillController {
    @Autowired
    private BillService billService;

    /**
     * API 001P01: create a bill
     *
     * @param dto group name, currency, list of users
     * @return public code and pass code
     */
    @PostMapping("/save")
    public ResponseEntity<BillResponseDto> saveBill(@Valid @RequestBody BillDto dto) {
        try {
            BillResponseDto bill = billService.saveBill(dto);
            return ResponseEntity.ok(bill);
        } catch (Exception e) {
            log.error("Error saveBill", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }

    /**
     * API 003P01: view a bill
     *
     * @param publicCode public code in url
     * @return group name, currency, list of users
     */
    @GetMapping("view")
    public ResponseEntity<BillDto> viewBill(@PathVariable String publicCode) {
        try {
            BillDto dto = billService.viewBill(publicCode);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            log.error("Error viewBill", e);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(null);
        }
    }


}
