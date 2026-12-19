package com.gdgoc.backend.recommendation.client;

import com.gdgoc.backend.recommendation.dto.AiRecommendationRequest;
import com.gdgoc.backend.recommendation.dto.AiRecommendationResponse;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

@Component
public class AiRecommendationClient {

    private final RestClient restClient;

    public AiRecommendationClient(
            @Value("${ai.ai2.base-url}") String baseUrl) {

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(5000);
        factory.setReadTimeout(60000);

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    public AiRecommendationResponse recommend(
            AiRecommendationRequest request) {

        return restClient.post()
                .uri("/recommend")
                .body(request)
                .retrieve()
                .body(AiRecommendationResponse.class);
    }
}