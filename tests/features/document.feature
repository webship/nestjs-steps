# The backend's OpenAPI document (/api-json), as @nestjs/swagger makes it from the demo's decorators, on Express and on
# Fastify alike.
Feature: The backend's OpenAPI document
  The document lists the operations, the sign-in they need and the fields of their bodies, and the answers match it.

  Background:
    Given the API base URL is "/"

  Scenario: The operations and what they need
    Then the backend should document "POST /v1/products"
    And the backend should document "DELETE /v1/products/{id}"
    And the backend should document "GET /v1/products/4"
    And the backend should document "POST /v1/products" as needing a sign-in
    And the backend should document "DELETE /v1/products/{id}" as needing a sign-in
    And the backend should document "POST /v1/products" with the required fields "name, price"
    And the backend should document "POST /v1/products" with the fields "description"
    And the backend should document "POST /v1/auth/login" with the required fields "username, password"

  Scenario: An answer with no body matches one documented without
    Given I am signed in to the backend as "editor"
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "Webship test cup", "price": 800 }
      """
    And I save the JSON property "id" as placeholder "{{product}}"
    Given I am signed in to the backend as "admin"
    When I send a DELETE request to "/v1/products/{{product}}"
    Then the API response code should be 204
    And the backend's answer should match its documented schema

  Scenario: The health check documents its answer
    When I send a GET request to "/v1/health"
    Then the backend's answer should match its documented schema
