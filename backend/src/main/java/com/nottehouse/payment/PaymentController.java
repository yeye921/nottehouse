package com.nottehouse.payment;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.nottehouse.member.CurrentMember;

@RestController
@RequestMapping("/api/payments")
public class PaymentController {

	private final PaymentService paymentService;

	public PaymentController(PaymentService paymentService) {
		this.paymentService = paymentService;
	}

	@PostMapping("/confirm")
	public ConfirmPaymentResponse confirm(@RequestBody ConfirmPaymentRequest request) {
		return paymentService.confirm(request, CurrentMember.id().orElse(null));
	}
}
