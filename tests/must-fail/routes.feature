# A path outside the API's prefix, asserted wrong on each platform and line, so the words each one answers with are
# pinned: Express's own HTML page on NestJS 12, Nest's JSON on 11 and on Fastify. They only read.
@must-fail
Feature: The backend's missing routes, asserted wrong
  Each scenario takes a missing route's answer for another 404, at its last step.

  Background:
    Given the API base URL is "/"

  @express @line-12
  Scenario: Express's own page, outside the prefix on NestJS 12
    Fails with: but it answered 404 "Cannot GET /nope" (a text/html page).
    When I send a GET request to "/nope"
    Then the backend should have answered 404 with "Product 99 not found"

  @express @line-11
  Scenario: Nest's own words, outside the prefix on Express with NestJS 11
    Fails with: but it answered 404 "Cannot GET /nope".
    When I send a GET request to "/nope"
    Then the backend should have answered 404 with "Product 99 not found"

  @fastify
  Scenario: Nest's own words, outside the prefix on Fastify
    Fails with: but it answered 404 "Cannot GET /nope".
    When I send a GET request to "/nope"
    Then the backend should have answered 404 with "Product 99 not found"
