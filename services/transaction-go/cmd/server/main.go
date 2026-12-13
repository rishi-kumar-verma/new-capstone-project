package main

import (
	"database/sql"
	"log"
	"net/http"
	"os"

	_ "github.com/lib/pq"

	"brokerflow/transaction-go/internal/httpapi"
	"brokerflow/transaction-go/internal/store"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "5002"
	}

	var repo store.Repository
	if dbURL := os.Getenv("DATABASE_URL"); dbURL != "" {
		db, err := sql.Open("postgres", dbURL)
		if err != nil {
			log.Fatalf("postgres open error: %v", err)
		}
		if err := db.Ping(); err != nil {
			log.Printf("postgres unavailable (%v), falling back to memory store", err)
			repo = store.NewMemoryRepo()
		} else {
			repo = store.NewPostgresRepo(db)
			log.Println("connected to PostgreSQL transaction_db")
		}
	} else {
		repo = store.NewMemoryRepo()
		log.Println("running with in-memory store")
	}

	srv := httpapi.NewServer(repo)
	log.Printf("transaction-go listening on :%s", port)
	log.Fatal(http.ListenAndServe(":"+port, srv.Routes()))
}
