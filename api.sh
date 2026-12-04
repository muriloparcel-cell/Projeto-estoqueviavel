#!/bin/bash
BASE="http://localhost:2020/api/v1"

api_get()    { curl -s "$BASE/$1" | jq; }
api_post()   { curl -s -X POST "$BASE/$1" -H "Content-Type: application/json" -d "$2" | jq; }
api_patch()  { curl -s -X PATCH "$BASE/$1" -H "Content-Type: application/json" -d "$2" | jq; }
api_put()    { curl -s -X PUT "$BASE/$1" -H "Content-Type: application/json" -d "$2" | jq; }
api_delete() { curl -s -X DELETE "$BASE/$1" | jq; }
