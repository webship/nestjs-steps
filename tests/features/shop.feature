# The shop's page, drawn on the server (hbs) outside the API's prefix: read with webship-js's own steps, beside this
# pack's. It needs no JavaScript.
@express
Feature: The shop's page
  The page lists the products the API serves.

  Scenario: The shop lists its products
    Given I am on the homepage
    Then I should see "Webship shop"
    And I should see "Notebook: 450"
    And I should see "Backpack: 3900"
