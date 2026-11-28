# The backend's OpenAPI document, asserted wrong. They only read.
@must-fail
Feature: The backend's OpenAPI document, asserted wrong
  Each scenario asserts something about the document, or an answer against it, that is not true, at its last step.

  Background:
    Given the API base URL is "/"

  Scenario: An operation the document does not have
    Fails with: The backend's document does not document PATCH /v1/products/{id}.
    Then the backend should document "PATCH /v1/products/{id}"

  Scenario: An open operation asserted to need a sign-in
    Fails with: Expected the backend's document to say GET /v1/products needs a sign-in, but it documents no sign-in for it.
    Then the backend should document "GET /v1/products" as needing a sign-in

  Scenario: A field the body does not have
    Fails with: Expected the backend's document to document "stock" in the body of POST /v1/products, but it does not.
    Then the backend should document "POST /v1/products" with the required fields "name, stock"

  Scenario: An optional field asserted required
    Fails with: Expected the backend's document to require "description" in the body of POST /v1/products, but it documents it as optional.
    Then the backend should document "POST /v1/products" with the required fields "name, description"

  Scenario: A sparse list does not match the whole product the document describes
    Fails with: Expected the answer 200 of GET /v1/products?fields=name to match its documented schema, but it does not: /0 must have required property 'id'
    When I send a GET request to "/v1/products?fields=name"
    Then the backend's answer should match its documented schema

  Scenario: A status the document leaves out
    Fails with: Expected the backend's document to document the answer 404 of GET /v1/products/{id}, but it documents 200.
    When I send a GET request to "/v1/products/99"
    Then the backend's answer should match its documented schema

  Scenario: A page that is no operation of the document
    Fails with: Expected GET / to be an operation of the backend's document, but the document does not document it.
    When I send a GET request to "/"
    Then the backend's answer should match its documented schema
