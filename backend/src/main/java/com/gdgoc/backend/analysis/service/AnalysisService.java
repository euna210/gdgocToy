package com.gdgoc.backend.analysis.service;

import com.gdgoc.backend.analysis.client.AiAnalysisClient;
import com.gdgoc.backend.analysis.dto.AnalysisResponse;
import com.gdgoc.backend.posting.dto.AiPostingDto;
import com.gdgoc.backend.posting.dto.PostingResponse;
import com.gdgoc.backend.posting.entity.Posting;
import com.gdgoc.backend.posting.repository.PostingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.function.Supplier;

@Service
@RequiredArgsConstructor
public class AnalysisService {

    private final AiAnalysisClient aiAnalysisClient;
    private final PdfTextExtractor pdfTextExtractor;
    private final PostingRepository postingRepository;

    public AnalysisResponse analyzeUrl(String url) {
        validateInput(url, "URL을 입력해주세요.");

        return analyzeAndSave(
                () -> aiAnalysisClient.analyzeUrl(url.strip()),
                "url"
        );
    }

    public AnalysisResponse analyzeText(String text) {
        validateInput(text, "공고 내용을 입력해주세요.");

        return analyzeAndSave(
                () -> aiAnalysisClient.analyzeText(text.strip()),
                "text"
        );
    }

    public AnalysisResponse analyzePdf(MultipartFile file) {
        String text = pdfTextExtractor.extract(file);

        return analyzeAndSave(
                () -> aiAnalysisClient.analyzeText(text),
                "pdf"
        );
    }

    private AnalysisResponse analyzeAndSave(
            Supplier<AiPostingDto> request,
            String sourceFormat
    ) {
        AiPostingDto result;

        try {
            result = request.get();

        } catch (RestClientResponseException e) {
            int status = e.getStatusCode().value();

            if (status == 400) {
                throw new ResponseStatusException(
                        HttpStatus.BAD_REQUEST,
                        "분석 요청이 올바르지 않습니다."
                );
            }

            if (status == 422) {
                throw new ResponseStatusException(
                        HttpStatus.UNPROCESSABLE_CONTENT,
                        "공고 내용을 읽을 수 없습니다."
                );
            }

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI 분석에 실패했습니다. 잠시 후 다시 시도해주세요."
            );

        } catch (RestClientException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI 서버에 연결할 수 없습니다."
            );
        }

        if (result == null || result.title() == null
                || result.title().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "AI 분석 결과가 올바르지 않습니다."
            );
        }

        Posting posting = result.toEntity();
        posting.setSourceFormat(sourceFormat);

        Posting saved = postingRepository.save(posting);

        return new AnalysisResponse(
                PostingResponse.from(saved),
                List.of()
        );
    }

    private void validateInput(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    message
            );
        }
    }
}