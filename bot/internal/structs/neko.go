package structs

type NekoFetch struct {
	Results []NekoResult `json:"results"`
}

type NekoResult struct {
	ArtistName string `json:"artist_name"`
	ArtistHref string `json:"artist_href"`
	SourceUrl string `json:"source_url"`
	Url string `json:"url"`
	Dimensions NekoDimensions `json:"dimensions"`
}

type NekoDimensions struct {
	Width int `json:"width"`
	Height int `json:"height"`
}