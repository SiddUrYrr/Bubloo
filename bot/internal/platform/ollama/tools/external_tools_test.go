package tools

import (
	"errors"
	"io"
	"net/http"
	"strings"
	"testing"
)

type roundTripperFunc func(*http.Request) (*http.Response, error)

func (roundTripper roundTripperFunc) RoundTrip(request *http.Request) (*http.Response, error) {
	return roundTripper(request)
}

func failingClient(err error) *http.Client {
	return &http.Client{
		Transport: roundTripperFunc(func(*http.Request) (*http.Response, error) {
			return nil, err
		}),
	}
}

func respondingClient(statusCode int, body string) *http.Client {
	return &http.Client{
		Transport: roundTripperFunc(func(request *http.Request) (*http.Response, error) {
			return &http.Response{
				StatusCode: statusCode,
				Body:       io.NopCloser(strings.NewReader(body)),
				Header:     make(http.Header),
				Request:    request,
			}, nil
		}),
	}
}

func TestWeatherErrorsDoNotExposeAPIKey(t *testing.T) {
	const apiKey = "sensitive-weather-key"

	_, err := getWeatherWithClient(apiKey, "test-city", failingClient(errors.New("network failure")))
	if err == nil || strings.Contains(err.Error(), apiKey) {
		t.Fatalf("expected a sanitized weather request error, got %v", err)
	}

	_, err = getWeatherWithClient(apiKey, "test-city", respondingClient(http.StatusUnauthorized, apiKey))
	if err == nil || strings.Contains(err.Error(), apiKey) {
		t.Fatalf("expected a sanitized weather response error, got %v", err)
	}
}

func TestSearchErrorsDoNotExposeQueryOrProviderBody(t *testing.T) {
	const query = "sensitive-search-query"

	_, err := vyntrSearchWithClient("provider-key", query, failingClient(errors.New("network failure")))
	if err == nil || strings.Contains(err.Error(), query) {
		t.Fatalf("expected a sanitized search request error, got %v", err)
	}

	_, err = vyntrSearchWithClient("provider-key", query, respondingClient(http.StatusUnauthorized, query))
	if err == nil || strings.Contains(err.Error(), query) {
		t.Fatalf("expected a sanitized search response error, got %v", err)
	}
}
