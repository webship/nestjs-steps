# The backend's docs, asserted wrong. They change nothing on the demo: the refused try-out adds nothing.
@must-fail @express @needs-javascript
Feature: The backend's docs, asserted wrong
  Each scenario asserts something about the docs that is not true, at its last step.

  Background:
    Given the API base URL is "/"
    When I open the backend's docs

  Scenario: An operation the docs do not list
    Fails with: The backend's docs do not list PATCH /v1/products/{id}.
    Then the backend's docs should list "PATCH /v1/products/{id}"

  Scenario: A refused try-out asserted accepted
    Fails with: Expected the backend's docs to show the answer 201 for POST /v1/products, but they show 401.
    When I try out "POST /v1/products" in the backend's docs with:
      """
      { "name": "Webship test lamp", "price": 2500 }
      """
    Then the backend's docs should show the answer 201

  Scenario: A text the answer does not have
    Fails with: Expected the backend's docs to show the answer 200 saying "Eraser" for GET /v1/products, but it says:
    When I try out "GET /v1/products" in the backend's docs
    Then the backend's docs should show the answer 200 saying "Eraser"

  Scenario: A parameter the operation does not have
    Fails with: DELETE /v1/products/{id} has no parameter "sku" in the backend's docs.
    When I try out "DELETE /v1/products/{id}" in the backend's docs with:
      | sku | 1 |

  Scenario: Signing out of docs that are not authorized
    Fails with: The backend's docs are not authorized: there is nothing to sign out of.
    When I sign out of the backend's docs

  Scenario: An answer read before any try-out
    Fails with: No operation was tried out in the backend's docs in this scenario.
    Then the backend's docs should show the answer 200
