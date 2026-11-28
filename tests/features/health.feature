# The backend's health, Terminus's answer (GET /v1/health): on 11 { status, info, error, details }; on 12 the same,
# with a responseTime in each check and a "degraded" state besides "ok" and "error".
Feature: The backend's health
  Terminus says the backend is healthy, and each check's state.

  Background:
    Given the API base URL is "/"

  Scenario: Healthy, its heap check up
    When I send a GET request to "/v1/health"
    Then the backend should be healthy
    And the backend's "memory_heap" check should be "up"
