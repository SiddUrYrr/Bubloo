package mongodb

import (
	"bytes"
	"crypto/aes"
	"crypto/cipher"
	"encoding/hex"
	"errors"
	"testing"

	"bot/internal/structs"
)

func encryptTestAPIKey(plaintext, key, iv []byte) []byte {
	block, _ := aes.NewCipher(key)
	paddingLength := aes.BlockSize - len(plaintext)%aes.BlockSize
	padded := append([]byte(nil), plaintext...)
	for range paddingLength {
		padded = append(padded, byte(paddingLength))
	}

	ciphertext := make([]byte, len(padded))
	cipher.NewCBCEncrypter(block, iv).CryptBlocks(ciphertext, padded)
	return ciphertext
}

func TestDecryptStoredAPIKeyReadsExistingEncryptedFormat(t *testing.T) {
	key := bytes.Repeat([]byte{0x42}, 32)
	iv := bytes.Repeat([]byte{0x24}, aes.BlockSize)
	t.Setenv("CRYPTO_SECRET_KEY", hex.EncodeToString(key))

	stored := structs.EncryptedAPI{
		IV:            hex.EncodeToString(iv),
		EncryptedData: hex.EncodeToString(encryptTestAPIKey([]byte("legacy-test-provider-key"), key, iv)),
	}

	got, err := decryptStoredAPIKey(stored)
	if err != nil {
		t.Fatalf("decryptStoredAPIKey returned an error: %v", err)
	}
	if got != "legacy-test-provider-key" {
		t.Fatalf("decrypted value mismatch")
	}
}

func TestDecryptStoredAPIKeyTreatsMissingCredentialAsOptional(t *testing.T) {
	_, err := decryptStoredAPIKey(structs.EncryptedAPI{})
	if !errors.Is(err, ErrOptionalAPIKeyNotConfigured) {
		t.Fatalf("expected ErrOptionalAPIKeyNotConfigured, got %v", err)
	}
}

func TestDecryptStoredAPIKeyRejectsIncompleteEncryptedCredential(t *testing.T) {
	_, err := decryptStoredAPIKey(structs.EncryptedAPI{IV: "incomplete"})
	if err == nil {
		t.Fatal("expected incomplete stored credential to return an error")
	}
	if errors.Is(err, ErrOptionalAPIKeyNotConfigured) {
		t.Fatal("incomplete stored credential must not be treated as an absent credential")
	}
}
