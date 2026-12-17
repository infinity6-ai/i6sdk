package relevancefashiondataz_test

import (
	"encoding/json"
	"testing"
	"time"

	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz"
	"github.com/infinity6-ai/i6sdk/sdkcorez/tabledataz/relevancefashiondataz"
	"github.com/stretchr/testify/require"
)

var (
	_ tabledataz.TableData = (*relevancefashiondataz.Catalog)(nil)
	_ tabledataz.TableData = (*relevancefashiondataz.Event)(nil)
	_ tabledataz.TableData = (*relevancefashiondataz.InferEventFbt)(nil)
)

func TestUnitEventSerialization(t *testing.T) {
	type testScenario struct {
		jsonStr string
		event   relevancefashiondataz.Event
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		// Test Deserialization (JSON -> Struct)
		var got relevancefashiondataz.Event
		err := json.Unmarshal([]byte(s.jsonStr), &got)
		require.NoError(t, err)

		// Assert that the timestamp matches within a second (to avoid minor format/timezone differences in string serialization)
		require.WithinDuration(t, s.event.CreatedAt, got.CreatedAt, time.Second)

		// Align CreatedAt exactly to perform exact field value checks
		got.CreatedAt = s.event.CreatedAt
		require.Equal(t, s.event, got)

		// Test Serialization (Struct -> JSON -> Struct)
		serialized, err := json.Marshal(s.event)
		require.NoError(t, err)

		var roundTrip relevancefashiondataz.Event
		err = json.Unmarshal(serialized, &roundTrip)
		require.NoError(t, err)

		roundTrip.CreatedAt = s.event.CreatedAt
		require.Equal(t, s.event, roundTrip)
	}

	t.Run("Basic event fields", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z"
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
			},
		})
	})

	t.Run("Click event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"click": {
					"price": 166.4,
					"sku_id": "146"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				Click: &relevancefashiondataz.Click{
					Price: 166.4,
					SkuId: "146",
				},
			},
		})
	})

	t.Run("AddToCart event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"add_to_cart": {
					"price": 166.42,
					"sku_id": "121"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				AddToCart: &relevancefashiondataz.AddToCart{
					Price: 166.42,
					SkuId: "121",
				},
			},
		})
	})

	t.Run("RemoveFromCart event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"remove_from_cart": {
					"price": 61.81,
					"sku_id": "113"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				RemoveFromCart: &relevancefashiondataz.RemoveFromCart{
					Price: 61.81,
					SkuId: "113",
				},
			},
		})
	})

	t.Run("Search event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"search": {
					"text": "camisa da barbie"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				Search: &relevancefashiondataz.Search{
					Text: "camisa da barbie",
				},
			},
		})
	})

	t.Run("Purchase event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"purchase": {
					"order_id": "8e37896a-7669-48b7-95fb-a661d6a1e597",
					"skus": [
						{
							"qtty": 1,
							"sku_id": "164",
							"unit_price": 259.29
						}
					]
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				Purchase: &relevancefashiondataz.Purchase{
					OrderId: "8e37896a-7669-48b7-95fb-a661d6a1e597",
					Skus: []*relevancefashiondataz.PurchaseSku{
						{
							Qtty:      1,
							SkuId:     "164",
							UnitPrice: 259.29,
						},
					},
				},
			},
		})
	})

	t.Run("Recraw event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"recraw": {
					"rec_id": "xpto",
					"model_id": "relevance-fashion-fbt",
					"payload": "{\"results\":[{\"skus\":[{\"sku_id\":\"28\"}],\"rating\":0.0726400166749954}]}"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				Recraw: &relevancefashiondataz.Recraw{
					RecId:   "xpto",
					ModelId: "relevance-fashion-fbt",
					Payload: `{"results":[{"skus":[{"sku_id":"28"}],"rating":0.0726400166749954}]}`,
				},
			},
		})
	})

	t.Run("InferPreSelect event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"infer_pre_select": {
					"model": {
						"id": "relevance-fashion-fbt",
						"version": "v1"
					},
					"payload": {
						"rec_id": "rec_01",
						"results": [
							{"rating": 0.95, "skus": [{"sku_id": "sku-1"}]}
						]
					}
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				InferPreSelect: &relevancefashiondataz.InferPreSelect{
					Model: &relevancefashiondataz.InferModel{
						Id:      "relevance-fashion-fbt",
						Version: "v1",
					},
					Payload: &relevancefashiondataz.InferPreSelectPayload{
						RecId: "rec_01",
						Results: []*relevancefashiondataz.InferResult{
							{
								Rating: 0.95,
								Skus: []*relevancefashiondataz.InferSku{
									{SkuId: "sku-1"},
								},
							},
						},
					},
				},
			},
		})
	})

	t.Run("InferPostSelect event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"infer_post_select": {
					"model": {
						"id": "relevance-fashion-fbt",
						"version": "v1"
					},
					"payload": {
						"rec_id": "rec_01",
						"selected_sku_ids": ["sku-1"],
						"unavailable_sku_ids": ["sku-2"]
					}
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				InferPostSelect: &relevancefashiondataz.InferPostSelect{
					Model: &relevancefashiondataz.InferModel{
						Id:      "relevance-fashion-fbt",
						Version: "v1",
					},
					Payload: &relevancefashiondataz.InferPostSelectPayload{
						RecId:             "rec_01",
						SelectedSkuIds:    []string{"sku-1"},
						UnavailableSkuIds: []string{"sku-2"},
					},
				},
			},
		})
	})

	t.Run("Recshow event payload", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"recshow": {
					"rec_id": "xpto",
					"payload": "{\"skus\":[{\"sku_id\":\"107\"}]}"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_123",
				StoreId:   new("ABC"),
				SessionId: new("sess_456"),
				UserId:    new("usr_789"),
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				Recshow: &relevancefashiondataz.Recshow{
					RecId:   "xpto",
					Payload: `{"skus":[{"sku_id":"107"}]}`,
				},
			},
		})
	})

	t.Run("Event fields with optional property P", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_123",
				"store_id": "ABC",
				"session_id": "sess_456",
				"user_id": "usr_789",
				"created_at": "2026-10-08T12:00:00Z",
				"ingested_at": "custom_param"
			}`,
			event: relevancefashiondataz.Event{
				ID:         "evt_123",
				StoreId:    new("ABC"),
				SessionId:  new("sess_456"),
				UserId:     new("usr_789"),
				CreatedAt:  time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				IngestedAt: "custom_param",
			},
		})
	})

	t.Run("Event with Partitions and Params ignoring version", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "evt_part_1",
				"created_at": "2026-10-08T12:00:00Z",
				"partitions": {
					"store_id": "ABC",
					"version": "v1"
				},
				"params": {
					"session_id": "sess_456",
					"display_id": "disp_789"
				},
				"click": {
					"price": 10.0,
					"sku_id": "sku_1"
				}
			}`,
			event: relevancefashiondataz.Event{
				ID:        "evt_part_1",
				CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
				Partitions: &relevancefashiondataz.EventPartitions{
					StoreId: "ABC",
				},
				Params: &relevancefashiondataz.EventParams{
					SessionId: new("sess_456"),
					DisplayId: func(s string) *string { return &s }("disp_789"),
				},
				Click: &relevancefashiondataz.Click{
					Price: 10.0,
					SkuId: "sku_1",
				},
			},
		})
	})
}

func TestUnitEventSchema(t *testing.T) {
	t.Run("EventPartitions Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.EventPartitions{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		props := s.Object(true)
		require.Contains(t, props, "store_id")
		require.NotContains(t, props, "version")
	})
	t.Run("EventParams Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.EventParams{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		props := s.Object(true)
		require.Contains(t, props, "session_id")
		require.Contains(t, props, "display_id")
		require.Contains(t, props, "user_id")
	})
	t.Run("Click Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Click{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("AddToCart Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.AddToCart{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("RemoveFromCart Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.RemoveFromCart{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("Search Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Search{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("PurchaseSku Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.PurchaseSku{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("Purchase Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Purchase{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("Recraw Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Recraw{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("Recshow Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Recshow{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("InferModel Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.InferModel{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("InferResult Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.InferResult{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("InferPreSelect Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.InferPreSelect{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})
	t.Run("InferPostSelect Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.InferPostSelect{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)
		require.NotEmpty(t, s.Object(true))
	})

	t.Run("Event Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Event{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)

		props := s.Object(true)
		require.Contains(t, props, "id")
		require.Contains(t, props, "created_at")
		require.Contains(t, props, "click")
		require.Contains(t, props, "purchase")
	})
}

func TestUnitCatalogSerialization(t *testing.T) {
	type testScenario struct {
		jsonStr string
		catalog relevancefashiondataz.Catalog
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()

		// Test Deserialization (JSON -> Struct)
		var got relevancefashiondataz.Catalog
		err := json.Unmarshal([]byte(s.jsonStr), &got)
		require.NoError(t, err)
		require.Equal(t, s.catalog, got)

		// Test Serialization (Struct -> JSON -> Struct)
		serialized, err := json.Marshal(s.catalog)
		require.NoError(t, err)

		var roundTrip relevancefashiondataz.Catalog
		err = json.Unmarshal(serialized, &roundTrip)
		require.NoError(t, err)
		require.Equal(t, s.catalog, roundTrip)
	}

	t.Run("Basic catalog fields", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "cat_123",
				"store_id": "ABC",
				"product_id": "prod_456",
				"sku_id": "sku_789",
				"sku_ds": "sku description",
				"inactive": false
			}`,
			catalog: relevancefashiondataz.Catalog{
				ID:        "cat_123",
				StoreId:   "ABC",
				ProductId: "prod_456",
				SkuId:     "sku_789",
				SkuDs:     "sku description",
				Inactive:  false,
			},
		})
	})

	t.Run("Inactive catalog item", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "cat_456",
				"store_id": "XYZ",
				"product_id": "prod_789",
				"sku_id": "sku_012",
				"sku_ds": "another description",
				"inactive": true
			}`,
			catalog: relevancefashiondataz.Catalog{
				ID:        "cat_456",
				StoreId:   "XYZ",
				ProductId: "prod_789",
				SkuId:     "sku_012",
				SkuDs:     "another description",
				Inactive:  true,
			},
		})
	})

	t.Run("Catalog fields with optional property P", func(t *testing.T) {
		check(t, testScenario{
			jsonStr: `{
				"id": "cat_123",
				"store_id": "ABC",
				"product_id": "prod_456",
				"sku_id": "sku_789",
				"sku_ds": "sku description",
				"inactive": false,
				"ingested_at": "custom_param_catalog"
			}`,
			catalog: relevancefashiondataz.Catalog{
				ID:         "cat_123",
				StoreId:    "ABC",
				ProductId:  "prod_456",
				SkuId:      "sku_789",
				SkuDs:      "sku description",
				Inactive:   false,
				IngestedAt: "custom_param_catalog",
			},
		})
	})
}

func TestUnitCatalogSchema(t *testing.T) {
	t.Run("Catalog Schema", func(t *testing.T) {
		s := (&relevancefashiondataz.Catalog{}).Schema()
		require.NotNil(t, s)
		require.NotNil(t, s.Object)

		props := s.Object(true)
		require.Contains(t, props, "id")
		require.Contains(t, props, "store_id")
		require.Contains(t, props, "product_id")
		require.Contains(t, props, "sku_id")
		require.Contains(t, props, "sku_ds")
		require.Contains(t, props, "inactive")
	})
}

func TestUnitEventValidation(t *testing.T) {
	validBaseEvent := func() relevancefashiondataz.Event {
		return relevancefashiondataz.Event{
			ID:        "evt_123",
			StoreId:   new("store_abc"),
			SessionId: new("sess_xyz"),
			CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
		}
	}

	type testScenario struct {
		event  relevancefashiondataz.Event
		errMsg string
	}

	check := func(t *testing.T, s testScenario) {
		t.Helper()
		err := s.event.Validate()
		if s.errMsg != "" {
			require.Error(t, err)
			require.Contains(t, err.Error(), s.errMsg)
			return
		}
		require.NoError(t, err)
	}

	t.Run("Valid event with Click only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Click = &relevancefashiondataz.Click{Price: 10.5, SkuId: "sku_1"}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with AddToCart only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.AddToCart = &relevancefashiondataz.AddToCart{Price: 20.0, SkuId: "sku_2"}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with RemoveFromCart only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.RemoveFromCart = &relevancefashiondataz.RemoveFromCart{Price: 15.0, SkuId: "sku_3"}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with Search only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Search = &relevancefashiondataz.Search{Text: "shoes"}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with Purchase only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Purchase = &relevancefashiondataz.Purchase{
			OrderId: "order_1",
			Skus: []*relevancefashiondataz.PurchaseSku{
				{SkuId: "sku_1", Qtty: 1, UnitPrice: 10.0},
			},
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with Recraw only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Recraw = &relevancefashiondataz.Recraw{
			RecId:   "rec_1",
			ModelId: "model_a",
			Payload: "{}",
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with Recshow only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Recshow = &relevancefashiondataz.Recshow{
			RecId:   "rec_2",
			Payload: "{}",
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with InferPreSelect only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.InferPreSelect = &relevancefashiondataz.InferPreSelect{
			Model: &relevancefashiondataz.InferModel{Id: "model_a", Version: "v1"},
			Payload: &relevancefashiondataz.InferPreSelectPayload{
				RecId: "rec_1",
				Results: []*relevancefashiondataz.InferResult{
					{
						Rating: 0.9,
						Skus: []*relevancefashiondataz.InferSku{
							{SkuId: "sku_1"},
						},
					},
				},
			},
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with InferPostSelect only", func(t *testing.T) {
		evt := validBaseEvent()
		evt.InferPostSelect = &relevancefashiondataz.InferPostSelect{
			Model: &relevancefashiondataz.InferModel{Id: "model_a", Version: "v1"},
			Payload: &relevancefashiondataz.InferPostSelectPayload{
				RecId:          "rec_1",
				SelectedSkuIds: []string{"sku_1"},
			},
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event with StoreId and SessionId in Partitions and Params", func(t *testing.T) {
		evt := relevancefashiondataz.Event{
			ID:         "evt_123",
			Partitions: &relevancefashiondataz.EventPartitions{StoreId: "store_abc"},
			Params:     &relevancefashiondataz.EventParams{SessionId: new("sess_xyz")},
			CreatedAt:  time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
			Click:      &relevancefashiondataz.Click{Price: 10.5, SkuId: "sku_1"},
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event without SessionId", func(t *testing.T) {
		evt := relevancefashiondataz.Event{
			ID:         "evt_123",
			Partitions: &relevancefashiondataz.EventPartitions{StoreId: "store_abc"},
			CreatedAt:  time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
			Click:      &relevancefashiondataz.Click{Price: 10.5, SkuId: "sku_1"},
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Valid event without StoreId", func(t *testing.T) {
		evt := relevancefashiondataz.Event{
			ID:        "evt_123",
			CreatedAt: time.Date(2026, 10, 8, 12, 0, 0, 0, time.UTC),
			Click:     &relevancefashiondataz.Click{Price: 10.5, SkuId: "sku_1"},
		}
		check(t, testScenario{event: evt})
	})

	t.Run("Invalid: No payload set", func(t *testing.T) {
		evt := validBaseEvent()
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate event payload",
		})
	})

	t.Run("Invalid: Multiple payloads set (Click and AddToCart)", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Click = &relevancefashiondataz.Click{Price: 10.5, SkuId: "sku_1"}
		evt.AddToCart = &relevancefashiondataz.AddToCart{Price: 20.0, SkuId: "sku_2"}
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate event payload",
		})
	})

	t.Run("Invalid: Multiple payloads set (Purchase and Search)", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Search = &relevancefashiondataz.Search{Text: "shoes"}
		evt.Purchase = &relevancefashiondataz.Purchase{
			OrderId: "ord_1",
			Skus: []*relevancefashiondataz.PurchaseSku{
				{SkuId: "sku_1", UnitPrice: 10.0, Qtty: 1},
			},
		}
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate event payload",
		})
	})

	t.Run("Invalid: Missing ID", func(t *testing.T) {
		evt := validBaseEvent()
		evt.ID = ""
		evt.Click = &relevancefashiondataz.Click{Price: 10.5, SkuId: "sku_1"}
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate id",
		})
	})

	t.Run("Invalid: Multiple payloads set (InferPreSelect and InferPostSelect)", func(t *testing.T) {
		evt := validBaseEvent()
		evt.InferPreSelect = &relevancefashiondataz.InferPreSelect{
			Model:   &relevancefashiondataz.InferModel{Id: "model_a"},
			Payload: &relevancefashiondataz.InferPreSelectPayload{RecId: "rec_1"},
		}
		evt.InferPostSelect = &relevancefashiondataz.InferPostSelect{
			Model:   &relevancefashiondataz.InferModel{Id: "model_a"},
			Payload: &relevancefashiondataz.InferPostSelectPayload{RecId: "rec_1"},
		}
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate event payload",
		})
	})

	t.Run("Invalid: Invalid nested InferPreSelect payload", func(t *testing.T) {
		evt := validBaseEvent()
		evt.InferPreSelect = &relevancefashiondataz.InferPreSelect{
			Model:   &relevancefashiondataz.InferModel{Id: "model_a"},
			Payload: &relevancefashiondataz.InferPreSelectPayload{RecId: ""},
		}
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate infer_pre_select",
		})
	})

	t.Run("Invalid: Invalid nested Click payload (missing SkuId)", func(t *testing.T) {
		evt := validBaseEvent()
		evt.Click = &relevancefashiondataz.Click{Price: 10.5, SkuId: ""}
		check(t, testScenario{
			event:  evt,
			errMsg: "failed to validate click",
		})
	})
}

func TestUnitInferEventFbtSerialization(t *testing.T) {
	jsonStr := `{
		"id": "inf_evt_123",
		"rec_id": "rec_001",
		"dataset": "ds_fashion",
		"store_id": "store_456",
		"model_id": "relevance-fashion-fbt",
		"model_version": "v1",
		"partitions": {
			"store_id": "store_456",
			"version": "v1"
		},
		"params": {
			"session_id": "sess_789",
			"user_id": "usr_abc",
			"display_id": "disp_789",
			"skus": [{"sku_id": "target_sku_1"}],
			"limit": 10
		},
		"pre_select": {
			"rec_id": "rec_001",
			"created_at": "2026-10-08T12:00:00Z",
			"results": [
				{
					"rating": 0.98,
					"skus": [{"sku_id": "cand_sku_1"}]
				}
			]
		},
		"post_select": {
			"rec_id": "rec_001",
			"created_at": "2026-10-08T12:00:01Z",
			"results": [
				{
					"rating": 0.98,
					"skus": [{"sku_id": "cand_sku_1"}]
				}
			],
			"selected_sku_ids": ["cand_sku_1"],
			"unavailable_sku_ids": ["cand_sku_2"]
		},
		"error": {
			"message": "partial pipeline warning"
		},
		"created_at": "2026-10-08T12:00:00Z",
		"finished_at": "2026-10-08T12:00:01Z",
		"ingested_at": "2026-10-08T12:00:01Z"
	}`

	var got relevancefashiondataz.InferEventFbt
	err := json.Unmarshal([]byte(jsonStr), &got)
	require.NoError(t, err)

	require.Equal(t, "inf_evt_123", got.ID)
	require.Equal(t, "rec_001", got.RecId)
	require.Equal(t, "ds_fashion", *got.Dataset)
	require.Equal(t, "store_456", got.StoreId)
	require.Equal(t, "relevance-fashion-fbt", got.ModelId)
	require.Equal(t, "v1", got.ModelVersion)
	require.NotNil(t, got.Partitions)
	require.Equal(t, "store_456", got.Partitions.StoreId)
	require.Equal(t, "v1", got.Partitions.Version)
	require.NotNil(t, got.Params)
	require.Equal(t, "sess_789", *got.Params.SessionId)
	require.Equal(t, "usr_abc", *got.Params.UserId)
	require.Equal(t, "disp_789", *got.Params.DisplayId)
	require.Len(t, got.Params.Skus, 1)
	require.Equal(t, "target_sku_1", got.Params.Skus[0].SkuId)
	require.Equal(t, 10, got.Params.Limit)
	require.NotNil(t, got.PreSelect)
	require.Equal(t, "rec_001", got.PreSelect.RecId)
	require.NotNil(t, got.PreSelect.CreatedAt)
	require.Len(t, got.PreSelect.Results, 1)
	require.Equal(t, 0.98, got.PreSelect.Results[0].Rating)
	require.NotNil(t, got.PostSelect)
	require.Equal(t, "rec_001", got.PostSelect.RecId)
	require.NotNil(t, got.PostSelect.CreatedAt)
	require.Equal(t, []string{"cand_sku_1"}, got.PostSelect.SelectedSkuIds)
	require.Equal(t, []string{"cand_sku_2"}, got.PostSelect.UnavailableSkuIds)
	require.NotNil(t, got.Error)
	require.Equal(t, "partial pipeline warning", got.Error.Message)
	require.NotNil(t, got.FinishedAt)

	// Round-trip marshal
	bytes, err := json.Marshal(got)
	require.NoError(t, err)

	var roundTrip relevancefashiondataz.InferEventFbt
	err = json.Unmarshal(bytes, &roundTrip)
	require.NoError(t, err)
	roundTrip.CreatedAt = got.CreatedAt
	require.Equal(t, got, roundTrip)
}

func TestUnitInferEventFbtSchema(t *testing.T) {
	s := (&relevancefashiondataz.InferEventFbt{}).Schema()
	require.NotNil(t, s)
	require.NotNil(t, s.Object)

	props := s.Object(true)
	require.Contains(t, props, "id")
	require.Contains(t, props, "rec_id")
	require.Contains(t, props, "dataset")
	require.Contains(t, props, "store_id")
	require.Contains(t, props, "model_id")
	require.Contains(t, props, "model_version")
	require.Contains(t, props, "partitions")
	require.Contains(t, props, "params")
	require.Contains(t, props, "pre_select")
	require.Contains(t, props, "post_select")
	require.Contains(t, props, "error")
	require.Contains(t, props, "finished_at")
	require.NotContains(t, props, "spec")
	require.Contains(t, props, "created_at")
	require.Contains(t, props, "ingested_at")

	errSchema := (&relevancefashiondataz.InferEventFbtError{}).Schema()
	require.NotNil(t, errSchema)
	require.Contains(t, errSchema.Object(true), "message")

	preSchema := (&relevancefashiondataz.InferEventFbtPreSelect{}).Schema()
	require.NotNil(t, preSchema)
	require.Contains(t, preSchema.Object(true), "created_at")

	postSchema := (&relevancefashiondataz.InferEventFbtPostSelect{}).Schema()
	require.NotNil(t, postSchema)
	require.Contains(t, postSchema.Object(true), "created_at")
}

func TestUnitInferEventFbtValidation(t *testing.T) {
	validEvent := func() relevancefashiondataz.InferEventFbt {
		return relevancefashiondataz.InferEventFbt{
			ID:           "evt_01",
			RecId:        "rec_01",
			StoreId:      "store_01",
			ModelId:      "relevance-fashion-fbt",
			ModelVersion: "v1",
			Partitions: &relevancefashiondataz.InferEventFbtPartitions{
				StoreId: "store_01",
				Version: "v1",
			},
			Params: &relevancefashiondataz.InferEventFbtParams{
				Skus: []*relevancefashiondataz.InferEventFbtSku{
					{SkuId: "sku_target"},
				},
			},
			PreSelect: &relevancefashiondataz.InferEventFbtPreSelect{
				RecId: "rec_01",
				Results: []*relevancefashiondataz.InferEventFbtResult{
					{
						Rating: 0.95,
						Skus:   []*relevancefashiondataz.InferEventFbtSku{{SkuId: "sku_match"}},
					},
				},
			},
			PostSelect: &relevancefashiondataz.InferEventFbtPostSelect{
				RecId:          "rec_01",
				SelectedSkuIds: []string{"sku_match"},
			},
		}
	}

	t.Run("Valid event passes validation", func(t *testing.T) {
		evt := validEvent()
		require.NoError(t, evt.Validate())
	})

	t.Run("Missing ID fails validation", func(t *testing.T) {
		evt := validEvent()
		evt.ID = ""
		err := evt.Validate()
		require.Error(t, err)
		require.Contains(t, err.Error(), "id is required")
	})

	t.Run("Missing RecId fails validation", func(t *testing.T) {
		evt := validEvent()
		evt.RecId = ""
		err := evt.Validate()
		require.Error(t, err)
		require.Contains(t, err.Error(), "rec_id is required")
	})

	t.Run("Missing StoreId fails validation when not in partitions either", func(t *testing.T) {
		evt := validEvent()
		evt.StoreId = ""
		evt.Partitions = nil
		err := evt.Validate()
		require.Error(t, err)
		require.Contains(t, err.Error(), "store_id is required")
	})

	t.Run("StoreId inferred from Partitions if empty on top-level", func(t *testing.T) {
		evt := validEvent()
		evt.StoreId = ""
		require.NoError(t, evt.Validate())
	})

	t.Run("Missing ModelId fails validation", func(t *testing.T) {
		evt := validEvent()
		evt.ModelId = ""
		err := evt.Validate()
		require.Error(t, err)
		require.Contains(t, err.Error(), "model_id is required")
	})

	t.Run("Missing ModelVersion fails validation when not in partitions either", func(t *testing.T) {
		evt := validEvent()
		evt.ModelVersion = ""
		evt.Partitions = nil
		err := evt.Validate()
		require.Error(t, err)
		require.Contains(t, err.Error(), "model_version is required")
	})

	t.Run("ModelVersion inferred from Partitions if empty on top-level", func(t *testing.T) {
		evt := validEvent()
		evt.ModelVersion = ""
		require.NoError(t, evt.Validate())
	})

	t.Run("Valid event with Error passes validation", func(t *testing.T) {
		evt := validEvent()
		evt.Error = &relevancefashiondataz.InferEventFbtError{Message: "timeout"}
		require.NoError(t, evt.Validate())
	})

	t.Run("Invalid Error with empty message fails validation", func(t *testing.T) {
		evt := validEvent()
		evt.Error = &relevancefashiondataz.InferEventFbtError{Message: ""}
		err := evt.Validate()
		require.Error(t, err)
		require.Contains(t, err.Error(), "message is required")
	})
}

func TestUnitInferEventFbtTableDataMethods(t *testing.T) {
	evt := &relevancefashiondataz.InferEventFbt{}
	require.Equal(t, "relevance-fashion-infer-event-fbt", evt.Table().Get())

	evt.SetIngestedAt("2026-12-16T17:00:00Z")
	require.Equal(t, "2026-12-16T17:00:00Z", evt.IngestedAt)

	require.Nil(t, evt.GetCreatedAt())
	now := time.Now()
	evt.CreatedAt = now
	require.Equal(t, &now, evt.GetCreatedAt())

	require.Nil(t, evt.GetFinishedAt())
	finished := now.Add(time.Second)
	evt.FinishedAt = &finished
	require.Equal(t, &finished, evt.GetFinishedAt())
}
