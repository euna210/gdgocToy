package com.gdgoc.backend.analysis.client;

import com.gdgoc.backend.posting.dto.AiPostingDto;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.util.Map;

@Component
public class AiAnalysisClient {

    private final RestClient restClient;

    public AiAnalysisClient(
            @Value("${ai.ai1.base-url}") String baseUrl
    ) {
        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(50));

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(factory)
                .build();
    }

    public AiPostingDto analyzeUrl(String url) {
        return analyze(Map.of("url", url));
    }

    public AiPostingDto analyzeText(String text) {
        return analyze(Map.of("text", text));
    }

    private AiPostingDto analyze(Map<String, String> body) {
        return restClient.post()
                .uri("/analyze")
                .contentType(MediaType.APPLICATION_JSON)
                .body(body)
                .retrieve()
                .body(AiPostingDto.class);
    }
}