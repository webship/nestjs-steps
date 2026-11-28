# Each scenario fails at its last step by design. They change nothing on the demo: they send requests and read the
# answers (the editor's removal is refused, the bodies are refused).
@must-fail
Feature: The backend's answers, asserted wrong
  Each scenario asserts something about an answer that is not true, at its last step.

  Background:
    Given the API base URL is "/"

  Scenario: An account the run does not have
    Fails with: The account "nobody" is not in worldParameters.users.
    Given I am signed in to the backend as "nobody"

  Scenario: A refusal taken for an acceptance
    Fails with: Expected the backend to have accepted GET /v1/products/99, but it answered 404 "Product 99 not found".
    When I send a GET request to "/v1/products/99"
    Then the backend should have accepted the request

  Scenario: A field refused for another reason
    Fails with: Expected the backend to have refused "price" with "must be positive", but its entry for "price" says "price must not be less than 0".
    Given I am signed in to the backend as "editor"
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "", "price": -1 }
      """
    Then the backend should have refused "price" with "must be positive"

  Scenario: A field the backend did not refuse
    Fails with: Expected the backend to have refused "stock", but its list has no entry about it.
    Given I am signed in to the backend as "editor"
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "", "price": -1 }
      """
    Then the backend should have refused "stock" with "should not exist"

  Scenario: One message taken for the ValidationPipe's list
    Fails with: Expected the backend to have refused "id" (a 400 listing the fields it refused), but it answered GET /v1/products/first with 400 "Validation failed (numeric string is expected)".
    When I send a GET request to "/v1/products/first"
    Then the backend should have refused "id" with "numeric string"

  Scenario: Not signed in, asserted not allowed
    Fails with: Expected the backend to have refused POST /v1/products as not allowed (403), but it answered 401 "Unauthorized".
    When I send a POST request to "/v1/products" with body:
      """
      { "name": "Webship test mug", "price": 1200 }
      """
    Then the backend should have refused me as not allowed

  Scenario: Not allowed, asserted not signed in
    Fails with: Expected the backend to have refused DELETE /v1/products/1 as not signed in (401), but it answered 403 "Forbidden resource".
    Given I am signed in to the backend as "editor"
    When I send a DELETE request to "/v1/products/1"
    Then the backend should have refused me as not signed in

  Scenario: Another message for the status
    Fails with: Expected the backend to have answered GET /v1/products/99 with 404 "Product 98 not found", but it answered 404 "Product 99 not found".
    When I send a GET request to "/v1/products/99"
    Then the backend should have answered 404 with "Product 98 not found"

  Scenario: A 404 of the app's own taken for a missing route
    Fails with: Expected the backend to have found no route for GET /v1/products/99, but it answered 404 "Product 99 not found": a 404 of the app's own.
    When I send a GET request to "/v1/products/99"
    Then the backend should have found no route for the request

  Scenario: An answer taken for a missing route
    Fails with: Expected the backend to have found no route for GET /v1/products, but it answered 200
    When I send a GET request to "/v1/products"
    Then the backend should have found no route for the request

  Scenario: Nest's own words for a path under the prefix
    Fails with: but it answered 404 "Cannot GET /v1/nope".
    When I send a GET request to "/v1/nope"
    Then the backend should have answered 404 with "Product 99 not found"

  Scenario: Healthy, asserted degraded
    Fails with: Expected the backend to be degraded, but its health is ok (200): memory_heap up.
    When I send a GET request to "/v1/health"
    Then the backend should be degraded

  Scenario: A check in another state
    Fails with: Expected the backend's "memory_heap" check to be "down", but it is "up".
    When I send a GET request to "/v1/health"
    Then the backend's "memory_heap" check should be "down"

  Scenario: A check the health does not have
    Fails with: Expected the backend's health to have a "database" check, but it has memory_heap up.
    When I send a GET request to "/v1/health"
    Then the backend's "database" check should be "up"

  Scenario: Another answer taken for the health
    Fails with: Expected the backend's health, but GET /v1/products answered 200
    When I send a GET request to "/v1/products"
    Then the backend should be healthy
