# A path the backend has no route for. Nest answers it in JSON ("Cannot GET /v1/nope"), on Express and on Fastify;
# on Express, a path outside the global prefix /v1 can be answered by Express itself, with its own HTML page that says
# the same (NestJS 12 does so; 11 answers it in Nest's JSON).
Feature: Routes the backend does not have
  A missing route is told from a 404 of the app's own, whichever of its two forms the backend answers with.

  Background:
    Given the API base URL is "/"

  Scenario: A path under the prefix that no route has
    When I send a GET request to "/v1/nope"
    Then the backend should have found no route for the request

  Scenario: A path outside the prefix
    When I send a GET request to "/nope"
    Then the backend should have found no route for the request

  Scenario: A method a path has no route for
    When I send a PATCH request to "/v1/products/1"
    Then the backend should have found no route for the request

  Scenario: A query goes with the path
    When I send a GET request to "/v1/nope?page=2"
    Then the backend should have found no route for the request
