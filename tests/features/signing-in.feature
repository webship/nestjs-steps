# The backend's own sign-in (POST /v1/auth/login), and the token it gives on the requests of webship-js's API steps.
# No browser: on Express and on Fastify alike.
Feature: Signing in to the backend
  A signed-in account's requests carry its bearer token; a wrong password, an empty sign-in and a request without
  the token are refused, each in Nest's own words.

  Background:
    Given the API base URL is "/"

  Scenario: Signed in, the backend knows who the token is
    Given I am signed in to the backend as "admin"
    When I send a GET request to "/v1/auth/profile"
    Then the backend should have accepted the request
    And the API response should have "username" equal to "admin"
    And the API response should have "role" equal to "admin"
    And the backend's answer should match its documented schema

  Scenario: A wrong password is refused
    When I send a POST request to "/v1/auth/login" with body:
      """
      { "username": "admin", "password": "not-the-password" }
      """
    Then the backend should have refused me as not signed in
    And the backend should have answered 401 with "Invalid username or password"

  Scenario: A sign-in without its fields is refused field by field
    When I send a POST request to "/v1/auth/login" with body:
      """
      {}
      """
    Then the backend should have refused "username" with "should not be empty"
    And the backend should have refused "password" with "must be a string"

  Scenario: Signed out, the token is gone
    Given I am signed in to the backend as "editor"
    And I am signed out of the backend
    When I send a GET request to "/v1/auth/profile"
    Then the backend should have refused me as not signed in
