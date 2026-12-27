// Bubloo modification notice: changed from upstream Cordfriend AI; Bubloo changes (c) 2026 Siddharth Kushwaha.
package commands

import (
	"bot/internal/response"
	"bot/internal/structs"
	"encoding/json"
	"fmt"
	"log"
	"net/http"
	"strings"

	"github.com/bwmarrin/discordgo"
)

func GenerateNeko(s *discordgo.Session, i *discordgo.InteractionCreate) error {
	err := response.DeferResponse(s, i, "Please wait while we fetch the images...")
	if err != nil {
		return err
	}

	interactionData := i.ApplicationCommandData()

	options := interactionData.Options
	optionMap := make(map[string]*discordgo.ApplicationCommandInteractionDataOption, len(options))

	for _, opt := range options {
		optionMap[opt.Name] = opt
	}

	var imageType string
	var imageCount int

	if opt, ok := optionMap["type"]; ok {
		imageType = strings.ToLower(opt.StringValue())
	}

	if opt, ok := optionMap["qty"]; ok {
		imageCount = int(opt.IntValue())
	}

	if imageCount > 10 {
		return fmt.Errorf("Please enter valid image count to generate (1 - 10 images).")
	}

	if imageCount == 0 {
		imageCount = 1
	}

	switch imageType {
	case "husbando":
	case "kitsune":
	case "neko":
	case "waifu":
		fmt.Println("Valid image type.")
	default:
		fmt.Printf("Image type '%v' inavid.\n", imageType)
		return fmt.Errorf("Image type '%v' inavid.", imageType)
	}

	url := fmt.Sprintf("https://nekos.best/api/v2/%s?amount=%d", imageType, imageCount)
	log.Println("URL:" + url)

	req, _ := http.NewRequest("GET", url, nil)
	req.Header.Set("User-Agent", "Bubloo/1.0")
	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}

	defer resp.Body.Close()

	var fetchResult structs.NekoFetch
	if err := json.NewDecoder(resp.Body).Decode(&fetchResult); err != nil {
		return err
	}

	embeds := make([]*discordgo.MessageEmbed, 0, len(fetchResult.Results))

	for _, result := range fetchResult.Results {
		embedMessage := fmt.Sprintf("Fetched from [nekos.best](https://nekos.best). View the original image [here](%v). Artist: [%v](%v)", result.SourceUrl, result.ArtistName, result.ArtistHref)

		embeds = append(embeds, &discordgo.MessageEmbed{
			Title:       imageType,
			Description: embedMessage,
			Type:        discordgo.EmbedTypeImage,
			Image: &discordgo.MessageEmbedImage{
				URL: result.Url,
			},
		})
	}

	responseMessage := fmt.Sprintf("[%v](https://nekos.best) fetched successfully", imageType)

	_, err = s.InteractionResponseEdit(i.Interaction, &discordgo.WebhookEdit{
		Embeds:  &embeds,
		Content: &responseMessage,
	})
	if err != nil {
		return fmt.Errorf("An error occurred while fetching images: %v", err)
	}

	return nil
}
