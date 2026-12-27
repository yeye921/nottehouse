package com.nottehouse.support;

import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import com.nottehouse.payment.TossPaymentsClient;

/** 테스트에서 실제 토스 대신 쓰는 가짜. 테스트가 응답을 정해 두고, 무엇이 불렸는지 확인합니다. */
@Component
@Primary
public class FakeTossPaymentsClient implements TossPaymentsClient {

	public record ConfirmCall(String paymentKey, String orderId, int amount, String idempotencyKey) {
	}

	/** 정해 두지 않으면(null) 요청받은 금액 그대로 "승인 완료"로 답합니다. */
	public volatile Result confirmResult;
	public volatile Result lookupResult;
	/** 승인 응답을 늦춰 동시 요청 상황을 만듭니다. */
	public volatile long confirmDelayMillis;
	public final List<ConfirmCall> confirmCalls = Collections.synchronizedList(new ArrayList<>());
	public final AtomicInteger lookupCalls = new AtomicInteger();

	public void reset() {
		confirmResult = null;
		lookupResult = new Unknown("not set");
		confirmDelayMillis = 0;
		confirmCalls.clear();
		lookupCalls.set(0);
	}

	public static Result done(String method, int amount) {
		return new Success(new TossPayment(TossPayment.DONE, method, amount,
				OffsetDateTime.parse("2026-12-11T14:30:00+09:00")), "{\"status\":\"DONE\"}");
	}

	public static Result status(String status) {
		return new Success(new TossPayment(status, null, 0, null), "{\"status\":\"" + status + "\"}");
	}

	public static Result rejected(int httpStatus, String code, String message) {
		return new Rejected(httpStatus, code, message, "{\"code\":\"" + code + "\"}");
	}

	@Override
	public Result confirm(String paymentKey, String orderId, int amount, String idempotencyKey) {
		confirmCalls.add(new ConfirmCall(paymentKey, orderId, amount, idempotencyKey));
		if (confirmDelayMillis > 0) {
			try {
				Thread.sleep(confirmDelayMillis);
			}
			catch (InterruptedException e) {
				Thread.currentThread().interrupt();
			}
		}
		Result result = confirmResult;
		return result != null ? result : done("카드", amount);
	}

	@Override
	public Result lookup(String paymentKey) {
		lookupCalls.incrementAndGet();
		return lookupResult;
	}
}
