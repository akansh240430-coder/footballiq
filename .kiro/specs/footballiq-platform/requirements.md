# Requirements Document

## Introduction

FootballIQ is an end-to-end AI-driven sports analytics platform for football clubs. It enables coaches, analysts, fitness staff, and club management to monitor player performance, predict injury risks, and make data-driven squad decisions. The platform combines machine learning models (XGBoost, Random Forest), explainable AI (SHAP), and interactive dashboards built on a React + FastAPI stack. It provides six core modules: a Squad Dashboard, Player Intelligence Panel, Squad Comparison Module, AI Prediction Center, Analytics & Insights Module, and Model Information Page. The system also supports JWT-based role authentication, PDF report generation, and optional live data integration.

---

## Glossary

- **Platform**: The FootballIQ application as a whole, comprising frontend, backend, ML pipeline, and database.
- **API**: The FastAPI backend service that exposes REST endpoints consumed by the Frontend.
- **Frontend**: The React.js single-page application served to end users.
- **ML_Engine**: The machine learning subsystem responsible for training, loading, and running performance and injury prediction models.
- **Performance_Model**: The XGBoost Regressor trained to predict a player's performance score.
- **Injury_Model**: The Random Forest Classifier trained to predict a player's injury risk score.
- **SHAP_Explainer**: The subsystem that computes SHAP values to explain individual predictions.
- **Dashboard**: The Squad Dashboard module displaying summary cards and player cards.
- **Player_Intelligence_Panel**: The detailed player view module showing metrics, charts, and AI recommendations.
- **Squad_Comparison_Module**: The interactive tabular comparison view for squad members.
- **AI_Prediction_Center**: The module where users submit inputs and receive ML predictions with SHAP explanations.
- **Analytics_Module**: The module displaying aggregated charts, distributions, and correlation data.
- **Model_Info_Page**: The page displaying model evaluation metrics.
- **Auth_Service**: The subsystem responsible for JWT-based authentication and role management.
- **Report_Generator**: The subsystem that produces PDF reports for players, injuries, and squad analyses.
- **Data_Pipeline**: The ETL pipeline that cleans, transforms, and loads player and match data.
- **Player**: A football player record stored in the database.
- **Match_History**: A record of a player's statistics for a single match.
- **Injury_History**: A record of a player's past injury events.
- **Performance_Score**: A numeric value in the range [0, 100] representing a player's predicted performance level.
- **Injury_Risk**: A numeric value in the range [0, 100] representing the predicted probability of injury.
- **Fatigue_Level**: A numeric value in the range [0, 100] representing a player's current physical fatigue.
- **Workload_Score**: A derived feature representing cumulative physical workload over a rolling period.
- **SHAP_Value**: A numeric value representing the marginal contribution of a single feature to a prediction.
- **Admin**: A user role with full system access including model retraining.
- **Coach**: A user role with access to all read operations and recommendation views.
- **Analyst**: A user role with access to all read operations and export functionality.
- **JWT**: JSON Web Token used for stateless authentication.

---

## Requirements

### Requirement 1: User Authentication and Role-Based Access Control

**User Story:** As a club staff member, I want to log in with my credentials and have access appropriate to my role, so that sensitive data and administrative functions are protected.

#### Acceptance Criteria

1. WHEN a user submits valid credentials (email and password), THE Auth_Service SHALL return a signed JWT with the user's role (Admin, Coach, or Analyst) and an expiry of 24 hours.
2. WHEN a user submits invalid credentials, THE Auth_Service SHALL return an HTTP 401 response with a descriptive error message within 500ms.
3. WHEN a request is received with an expired or invalid JWT, THE API SHALL return an HTTP 401 response and reject the request.
4. WHILE a user holds the Coach or Analyst role, THE API SHALL deny access to administrative endpoints and return HTTP 403.
5. WHEN a user's JWT expires, THE Frontend SHALL redirect the user to the login page.
6. THE Auth_Service SHALL store passwords as bcrypt hashes with a minimum cost factor of 12.

---

### Requirement 2: Squad Dashboard

**User Story:** As a coach or analyst, I want to see a high-level summary of my squad with filterable player cards, so that I can quickly assess team status at a glance.

#### Acceptance Criteria

1. WHEN the Dashboard loads, THE Dashboard SHALL display summary cards showing: total active players, average Performance_Score, count of players with Injury_Risk ≥ 65, top scorer by goals, average team Fatigue_Level, and available squad percentage (players with Injury_Risk < 65).
2. WHEN the Dashboard loads, THE Dashboard SHALL render one player card per Player record, displaying the player's photo, name, team, nationality, position, age, Performance_Score, and Injury_Risk.
3. WHEN a user applies a position filter, THE Dashboard SHALL display only the player cards where the player's position matches the selected value within 300ms.
4. WHEN a user applies an age range filter, THE Dashboard SHALL display only the player cards where the player's age falls within the specified minimum and maximum values within 300ms.
5. WHEN a user applies a nationality filter, THE Dashboard SHALL display only the player cards where the player's nationality matches the selected value within 300ms.
6. WHEN a user selects a sort option, THE Dashboard SHALL re-order player cards by the chosen attribute (name, Performance_Score, or Injury_Risk) in ascending or descending order within 300ms.
7. IF the API returns no player records, THEN THE Dashboard SHALL display a message indicating that no players match the current filters.

---

### Requirement 3: Player Intelligence Panel

**User Story:** As a coach, I want to view a detailed profile for any player, so that I can understand their fitness, form, and injury risk before making selection decisions.

#### Acceptance Criteria

1. WHEN a user selects a player card, THE Player_Intelligence_Panel SHALL display the player's personal information (name, team, nationality, position, age), contract status, current Fatigue_Level, and current Injury_Risk.
2. WHEN the Player_Intelligence_Panel loads for a player, THE Player_Intelligence_Panel SHALL render a horizontal bar chart displaying the player's sprint speed, pass accuracy, distance per game, fatigue level, and minutes played.
3. WHEN the Player_Intelligence_Panel loads for a player with at least 10 Match_History records, THE Player_Intelligence_Panel SHALL render a line chart showing the player's performance rating across the last 10 matches in chronological order.
4. WHEN the Player_Intelligence_Panel loads for a player, THE Player_Intelligence_Panel SHALL display an injury risk breakdown listing the contribution of fatigue, workload, injury history count, and match congestion to the overall Injury_Risk score.
5. WHEN a player's Injury_Risk is greater than 65, THE Player_Intelligence_Panel SHALL display the recommendation "Rest Recommended".
6. WHEN a player's Injury_Risk is between 35 and 64 inclusive, THE Player_Intelligence_Panel SHALL display the recommendation "Monitor Workload".
7. WHEN a player's Injury_Risk is less than 35, THE Player_Intelligence_Panel SHALL display the recommendation "Fit To Play".
8. WHEN a player's Fatigue_Level is greater than 75, THE Player_Intelligence_Panel SHALL display the additional recommendation "Recovery Session".
9. WHEN a player's distance per game has decreased by more than 20% compared to their season average, THE Player_Intelligence_Panel SHALL display the additional recommendation "Fitness Review".
10. IF the player has fewer than 10 Match_History records, THEN THE Player_Intelligence_Panel SHALL display a message stating that insufficient match data is available for trend analysis.

---

### Requirement 4: Squad Comparison Module

**User Story:** As an analyst, I want to compare all squad members side by side in a sortable, searchable table, so that I can identify relative strengths and weaknesses across the squad.

#### Acceptance Criteria

1. WHEN the Squad_Comparison_Module loads, THE Squad_Comparison_Module SHALL render a table with one row per Player, displaying columns for name, position, age, goals, assists, pass accuracy, sprint speed, distance per game, Fatigue_Level, Performance_Score, and Injury_Risk.
2. WHEN a user types in the search field, THE Squad_Comparison_Module SHALL filter the table to rows where the player's name contains the search string (case-insensitive) within 300ms.
3. WHEN a user clicks a column header, THE Squad_Comparison_Module SHALL sort the table rows by that column in ascending order; a second click on the same column SHALL sort in descending order.
4. WHEN the table contains more than 20 rows, THE Squad_Comparison_Module SHALL paginate results to display 20 rows per page and render page navigation controls.
5. WHEN a user requests a CSV export, THE Squad_Comparison_Module SHALL generate and download a CSV file containing all currently filtered and sorted player data within 3 seconds.
6. WHEN a user requests a PDF export, THE Squad_Comparison_Module SHALL generate and download a PDF file containing all currently filtered and sorted player data within 5 seconds.
7. THE Squad_Comparison_Module SHALL display a green indicator (🟢) for Injury_Risk < 35, a yellow indicator (🟡) for Injury_Risk between 35 and 64 inclusive, and a red indicator (🔴) for Injury_Risk ≥ 65.

---

### Requirement 5: AI Prediction Center — Performance Prediction

**User Story:** As an analyst, I want to input player metrics and receive a predicted performance score with an explanation, so that I can evaluate hypothetical scenarios and player potential.

#### Acceptance Criteria

1. WHEN a user submits a performance prediction request with valid inputs (goals_per_game, assists_per_game, pass_accuracy, sprint_speed, distance_per_game, fatigue_level, position, age), THE AI_Prediction_Center SHALL return a Performance_Score in the range [0, 100] and a confidence value in the range [0, 1] within 2 seconds.
2. WHEN a performance prediction is returned, THE AI_Prediction_Center SHALL display a SHAP feature importance bar chart showing the contribution of each input feature to the predicted Performance_Score.
3. WHEN a performance prediction is returned, THE AI_Prediction_Center SHALL display a SHAP waterfall chart for the individual prediction.
4. WHEN a performance prediction is returned, THE AI_Prediction_Center SHALL display a SHAP force plot for the individual prediction.
5. IF any required input field is missing or contains a value outside its valid range, THEN THE AI_Prediction_Center SHALL display a field-level validation error and not submit the request to the API.
6. THE Performance_Model SHALL achieve an R² score of at least 0.85 on the held-out test set.

---

### Requirement 6: AI Prediction Center — Injury Prediction

**User Story:** As a fitness coach, I want to input a player's load and history metrics and receive a predicted injury risk with an explanation, so that I can proactively manage player availability.

#### Acceptance Criteria

1. WHEN a user submits an injury prediction request with valid inputs (age, injury_history_count, fatigue_level, weekly_training_load, minutes_played_season, games_in_last_30_days, days_since_last_injury), THE AI_Prediction_Center SHALL return an Injury_Risk score in the range [0, 100] and a confidence value in the range [0, 1] within 2 seconds.
2. WHEN an injury prediction is returned, THE AI_Prediction_Center SHALL display a SHAP feature importance bar chart showing the contribution of each input feature to the predicted Injury_Risk.
3. WHEN an injury prediction is returned, THE AI_Prediction_Center SHALL display a SHAP waterfall chart for the individual prediction.
4. WHEN an injury prediction is returned, THE AI_Prediction_Center SHALL display a SHAP force plot for the individual prediction.
5. IF any required input field is missing or contains a value outside its valid range, THEN THE AI_Prediction_Center SHALL display a field-level validation error and not submit the request to the API.
6. THE Injury_Model SHALL achieve a classification accuracy of at least 0.80, precision of at least 0.78, recall of at least 0.78, F1-score of at least 0.78, and ROC-AUC of at least 0.85 on the held-out test set.

---

### Requirement 7: Analytics & Insights Module

**User Story:** As an analyst, I want to view aggregated charts and correlations across the squad, so that I can identify trends and patterns that inform tactical and fitness decisions.

#### Acceptance Criteria

1. WHEN the Analytics_Module loads, THE Analytics_Module SHALL render a bar chart showing the average Performance_Score grouped by player position.
2. WHEN the Analytics_Module loads, THE Analytics_Module SHALL render a histogram showing the distribution of player ages across the squad.
3. WHEN the Analytics_Module loads, THE Analytics_Module SHALL render a chart showing the distribution of Injury_Risk categories (low, medium, high) across the squad.
4. WHEN the Analytics_Module loads, THE Analytics_Module SHALL render a line chart showing the average team Fatigue_Level over the last 12 weeks.
5. WHEN the Analytics_Module loads, THE Analytics_Module SHALL render a correlation heatmap displaying pairwise Pearson correlation coefficients for: Fatigue_Level vs Injury_Risk, sprint speed vs Performance_Score, and age vs Injury_Risk.
6. IF fewer than 5 Player records exist, THEN THE Analytics_Module SHALL display a message indicating that insufficient data is available to generate meaningful analytics.

---

### Requirement 8: Model Information Page

**User Story:** As an analyst or admin, I want to view the evaluation metrics for both ML models, so that I can assess model quality and build trust in the predictions.

#### Acceptance Criteria

1. WHEN the Model_Info_Page loads, THE Model_Info_Page SHALL display the Performance_Model's training and test R², MAE, and RMSE values.
2. WHEN the Model_Info_Page loads, THE Model_Info_Page SHALL display the Injury_Model's accuracy, precision, recall, F1-score, and ROC-AUC on the test set.
3. WHEN a user with the Admin role clicks the "Retrain Models" button, THE API SHALL trigger ML_Engine retraining and return a job status within 500ms.
4. WHILE ML_Engine retraining is in progress, THE Model_Info_Page SHALL display a progress indicator and disable the "Retrain Models" button.
5. WHEN retraining completes, THE Model_Info_Page SHALL refresh the displayed metrics to reflect the updated model without requiring a full page reload.
6. WHILE a user holds the Coach or Analyst role, THE Model_Info_Page SHALL not display the "Retrain Models" button.

---

### Requirement 9: Machine Learning Pipeline

**User Story:** As a data scientist, I want the ML pipeline to clean, engineer features from, and train on football player data, so that the models remain accurate and up to date.

#### Acceptance Criteria

1. THE Data_Pipeline SHALL remove duplicate player and match records before training.
2. THE Data_Pipeline SHALL impute missing numeric values using the column median and missing categorical values using the column mode before training.
3. THE Data_Pipeline SHALL cap numeric outliers at the 1st and 99th percentile before training.
4. THE Data_Pipeline SHALL apply min-max scaling to all numeric features before passing data to the ML_Engine.
5. THE Data_Pipeline SHALL encode the position and nationality fields using one-hot encoding before training.
6. THE Data_Pipeline SHALL compute and include the following engineered features before training: Goal_Contribution_Rate, Fitness_Index, Workload_Score, Match_Congestion_Index, Performance_Trend, Recovery_Score, and Injury_Frequency_Index.
7. WHEN the Data_Pipeline completes preprocessing, THE ML_Engine SHALL train the Performance_Model using XGBoost Regressor and the Injury_Model using Random Forest Classifier on the processed dataset.
8. WHEN training completes, THE ML_Engine SHALL persist both models to disk in a versioned format.
9. WHEN the API starts, THE ML_Engine SHALL load the latest persisted model versions into memory within 10 seconds.

---

### Requirement 10: Player and Match Data Management

**User Story:** As a system administrator, I want player, match, and injury records to be stored and retrievable through the API, so that all modules have consistent access to up-to-date data.

#### Acceptance Criteria

1. THE API SHALL expose a paginated GET endpoint that returns Player records with optional filters for position, nationality, team, and age range.
2. WHEN a valid Player creation request is received, THE API SHALL persist the new Player record and return HTTP 201 with the created record within 500ms.
3. WHEN a valid Player update request is received, THE API SHALL update the existing Player record and return HTTP 200 with the updated record within 500ms.
4. WHEN a Player deletion request is received for a player that has associated Match_History or Injury_History records, THE API SHALL return HTTP 409 and not delete the Player record.
5. THE API SHALL expose a GET endpoint that returns all Match_History records for a given player_id, ordered by match_date descending.
6. THE API SHALL expose a GET endpoint that returns all Injury_History records for a given player_id, ordered by start_date descending.
7. IF a request references a player_id that does not exist, THEN THE API SHALL return HTTP 404 with a descriptive error message.

---

### Requirement 11: PDF Report Generation

**User Story:** As a coach or analyst, I want to export a PDF report for a player, an injury assessment, or a full squad analysis, so that I can share insights with staff who do not use the platform directly.

#### Acceptance Criteria

1. WHEN a user requests a player PDF report, THE Report_Generator SHALL produce a PDF containing the player's personal information, physical metrics, recent form chart, injury risk breakdown, and AI recommendation within 10 seconds.
2. WHEN a user requests an injury assessment PDF, THE Report_Generator SHALL produce a PDF containing the player's Injury_Risk score, contributing factors, SHAP explanations, and recommended actions within 10 seconds.
3. WHEN a user requests a squad analysis PDF, THE Report_Generator SHALL produce a PDF containing all summary statistics, the position-wise performance chart, and the full squad comparison table within 15 seconds.
4. IF the Report_Generator fails to produce a PDF within the specified time, THEN THE API SHALL return HTTP 504 with an error message indicating the report generation timed out.

---

### Requirement 12: Live Data Integration (Optional Feature)

**User Story:** As an admin, I want the platform to optionally sync live player data from external sources, so that the squad data remains current without manual entry.

#### Acceptance Criteria

1. WHERE live data integration is enabled, THE Data_Pipeline SHALL fetch player and match data from at least one of: FBref, StatsBomb, or API-Football on a configurable schedule.
2. WHERE live data integration is enabled, WHEN a fetch from an external source fails, THE Data_Pipeline SHALL log the error with a timestamp and retry after a configurable interval of at least 60 seconds.
3. WHERE live data integration is enabled, THE Data_Pipeline SHALL deduplicate incoming records against existing database entries before persisting them.
4. WHERE live data integration is enabled, THE API SHALL expose an endpoint that allows an Admin to manually trigger a data sync and returns the sync job status within 500ms.

---

### Requirement 13: Data Round-Trip Integrity

**User Story:** As a system administrator, I want player and prediction data to be serialized and deserialized consistently, so that no data is lost or corrupted through API boundaries.

#### Acceptance Criteria

1. THE API SHALL serialize all Player, Match_History, and Injury_History records to JSON using Pydantic schemas.
2. FOR ALL valid Player records, serializing a record to JSON and deserializing the JSON back to a Player object SHALL produce a record equal to the original (round-trip property).
3. FOR ALL valid prediction request payloads, serializing a payload to JSON and deserializing the JSON SHALL produce a payload equal to the original (round-trip property).
4. WHEN the API receives a JSON payload with unexpected fields, THE API SHALL ignore the unexpected fields and process the request using only the defined schema fields.
