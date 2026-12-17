
package com.gdgoc.backend;

import com.gdgoc.backend.posting.dto.AiPostingDto;
import com.gdgoc.backend.posting.entity.Posting;
import com.gdgoc.backend.posting.repository.PostingRepository;

import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

import java.io.InputStream;
import java.util.Arrays;
import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final PostingRepository postingRepository;
    private final ObjectMapper objectMapper;

    public DataInitializer(
            PostingRepository postingRepository,
            ObjectMapper objectMapper
    ) {
        this.postingRepository = postingRepository;
        this.objectMapper = objectMapper;
    }

    @Override
    public void run(String... args) throws Exception {

        if (postingRepository.count() != 0) {
            return;
        }

        ClassPathResource resource =
                new ClassPathResource("data/postings_v2.json");

        try (InputStream inputStream = resource.getInputStream()) {

            AiPostingDto[] data = objectMapper.readValue(
                    inputStream,
                    AiPostingDto[].class
            );

            List<Posting> postings = Arrays.stream(data)
                    .map(AiPostingDto::toEntity)
                    .toList();

            postingRepository.saveAll(postings);

            System.out.println(
                    "샘플 공고 " + postings.size() + "개 저장 완료"
            );
        }
    }
}
