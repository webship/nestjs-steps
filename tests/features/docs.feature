# The backend's docs, Swagger UI at /api. The refusals these scenarios ask for (401, 400, 403) are logged by the
# browser as console errors: cucumber.js lets those exact ones through (IGNORED), and each scenario checks the refusal
# itself. What a scenario adds, the admin removes through the API in the same scenario.
@express @needs-javascript
Feature: The backend's docs
  The docs list the operations, take an account's token, try operations out and show their answers.

  Background:
    Given the API base URL is "/"
    When I open the backend's docs

  Scenario: The docs list the operations
    Then the backend's docs should list "GET /v1/products"
    And the backend's docs should list "POST /v1/products"
    And the backend's docs should list "DELETE /v1/products/{id}"

  Scenario: Anyone tries out the products' list
    When I try out "GET /v1/products" in the backend's docs
    Then the backend's docs should show the answer 200 saying "Notebook"

  Scenario: Adding a product from the docs before signing in
    When I try out "POST /v1/products" in the backend's docs with:
      """
      { "name": "Webship test lamp", "price": 2500 }
      """
    Then the backend's docs should show the answer 401 saying "Unauthorized"

  Scenario: Authorized, the editor adds a product, and the admin removes it
    When I authorize the backend's docs as "editor"
    And I try out "POST /v1/products" in the backend's docs with:
      """
      { "name": "Webship test lamp", "price": 2500 }
      """
    Then the backend's docs should show the answer 201 saying "Webship test lamp"
    And I should not see "Bearer ey"
    When I save the "id" of the backend's docs' answer as placeholder "{{product}}"
    Given I am signed in to the backend as "admin"
    When I send a DELETE request to "/v1/products/{{product}}"
    Then the API response code should be 204

  Scenario: A price the backend refuses, from the docs
    When I authorize the backend's docs as "editor"
    And I try out "POST /v1/products" in the backend's docs with:
      """
      { "name": "Webship test lamp", "price": -5 }
      """
    Then the backend's docs should show the answer 400 saying "price must not be less than 0"

  Scenario: The editor may not remove a product from the docs
    When I authorize the backend's docs as "editor"
    And I try out "DELETE /v1/products/{id}" in the backend's docs with:
      | id | 1 |
    Then the backend's docs should show the answer 403 saying "Forbidden resource"

  Scenario: Signed out of the docs, the backend refuses again
    When I authorize the backend's docs as "editor"
    And I sign out of the backend's docs
    And I try out "POST /v1/products" in the backend's docs with:
      """
      { "name": "Webship test lamp", "price": 2500 }
      """
    Then the backend's docs should show the answer 401
