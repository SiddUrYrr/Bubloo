package tools

import (
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"time"

	"github.com/openai/openai-go"
	"github.com/openai/openai-go/shared"
)

type VyntrSearchArgs struct {
	SearchQuery string `json:"search_query"`
}

func GetVyntrSearchTool() openai.ChatCompletionToolParam {
	return openai.ChatCompletionToolParam{
		Function: shared.FunctionDefinitionParam{
			Name:        "search_web",
			Description: openai.String("Searches the web for up-to-date information"),
			Parameters: shared.FunctionParameters{
				"type": "object",
				"properties": map[string]any{
					"search_query": map[string]any{
						"type":        "string",
						"description": "The query you want to search for",
					},
				},
				"required": []string{"search_query"},
			},
		},
	}
}

func VyntrSearch(apiKey string, query string) (string, error) {
	client := &http.Client{Timeout: 10 * time.Second}
	return vyntrSearchWithClient(apiKey, query, client)
}

func vyntrSearchWithClient(apiKey string, query string, client *http.Client) (string, error) {
	searchURL, err := url.Parse("https://vyntr.com/api/v1/search")
	if err != nil {
		return "", errors.New("failed to create search request")
	}
	queryValues := searchURL.Query()
	queryValues.Set("q", query)
	searchURL.RawQuery = queryValues.Encode()

	req, err := http.NewRequest("GET", searchURL.String(), nil)
	if err != nil {
		return "", errors.New("failed to create search request")
	}

	req.Header.Set("Authorization", "Bearer "+apiKey)

	resp, err := client.Do(req)
	if err != nil {
		return "", errors.New("search provider request failed")
	}

	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("search provider returned status %d", resp.StatusCode)
	}

	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", errors.New("failed to read search provider response")
	}

	return string(body), nil
}
