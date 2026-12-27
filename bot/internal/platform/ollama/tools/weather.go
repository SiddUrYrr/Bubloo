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

type GetWeatherArgs struct {
	Locations string `json:"location"`
}

func GetWeatherTool() openai.ChatCompletionToolParam {
	return openai.ChatCompletionToolParam{
		Function: shared.FunctionDefinitionParam{
			Name:        "fetch_weather",
			Description: openai.String("Fetches the weather given a location"),
			Parameters: shared.FunctionParameters{
				"type": "object",
				"properties": map[string]any{
					"location": map[string]any{
						"type":        "string",
						"description": "The name of the location you want to fetch the weather for",
					},
				},
				"required": []string{"location"},
			},
		},
	}
}

func GetWeather(apiKey string, location string) (string, error) {
	client := &http.Client{Timeout: 10 * time.Second}
	return getWeatherWithClient(apiKey, location, client)
}

func getWeatherWithClient(apiKey string, location string, client *http.Client) (string, error) {
	weatherURL, err := url.Parse("https://api.openweathermap.org/data/2.5/weather")
	if err != nil {
		return "", errors.New("failed to create weather request")
	}
	query := weatherURL.Query()
	query.Set("q", location)
	query.Set("appid", apiKey)
	weatherURL.RawQuery = query.Encode()

	resp, err := client.Get(weatherURL.String())
	if err != nil {
		return "", errors.New("weather provider request failed")
	}
	defer resp.Body.Close()

	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("weather provider returned status %d", resp.StatusCode)
	}

	bodyBytes, err := io.ReadAll(resp.Body)
	if err != nil {
		return "", errors.New("failed to read weather provider response")
	}

	return string(bodyBytes), nil
}
