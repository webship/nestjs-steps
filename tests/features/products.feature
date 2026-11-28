# The shop's products through the API: anyone reads them, a signed-in account adds one, only an admin removes one.
# What a scenario adds is named "Webship test …", and the admin removes it in the same scenario, so the run leaves
# the demo's three products as it found them.
Feature: The backend's products
  The ValidationPipe refuses a body field by field, a pipe of a parameter and the app's own exceptions say one
  message, and the guards refuse who is not signed in or not allowed.

  Background:
    Given the API base URL is "/"

  Scenario: Anyone reads the products, as documented
    When I send a GET request to "/v1/products"
    Then the backend should have accepted the request
    And the API response should contain "Notebook"
    And the backend's answer should match its documented schema

  Scenario: A product the shop does not have
    When I send a GET request to "/v1/products/99"
    Then the backend should have answered 404 with "Product 99 not found"

  Scenario: An id that is not a number
    When I send a GET request to "/v1/products/first"
    Then the backend should have answered 400 with "numeric string is expected"

  Scenario: Adding a product wants a signed-in account
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "Webship test mug", "price": 1200 }
      """
    Then the backend should have refused me as not signed in

  Scenario: The ValidationPipe refuses each field it does not take
    Given I am signed in to the backend as "editor"
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "", "price": -1, "colour": "red" }
      """
    Then the backend should have refused "name" with "should not be empty"
    And the backend should have refused "price" with "must not be less than 0"
    And the backend should have refused "colour" with "should not exist"

  Scenario: An editor adds a product, and only an admin removes it
    Given I am signed in to the backend as "editor"
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "Webship test mug", "price": 1200 }
      """
    Then the backend should have accepted the request
    And the API response code should be 201
    And the backend's answer should match its documented schema
    When I save the JSON property "id" as placeholder "{{product}}"
    And I send a DELETE request to "/v1/products/{{product}}"
    Then the backend should have refused me as not allowed
    Given I am signed in to the backend as "admin"
    When I send a DELETE request to "/v1/products/{{product}}"
    Then the backend should have accepted the request
    And the API response code should be 204
    When I send a GET request to "/v1/products"
    Then the API response should not contain "Webship test"
