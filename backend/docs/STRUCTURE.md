# Backend structure

```
backend/
├── src/main/kotlin/       code
├── src/main/resources/    settings, migrations, sample images
├── src/test/kotlin/       tests, same folders as the code
├── docs/                  this file and the Spring links
├── gradle/                Gradle wrapper, nothing to install
├── data/uploads/          locally uploaded images (not in Git)
└── build/                 build output (not in Git)
```

## Code

```
hu/bme/dsk/
├── DskApplication.kt      entry point
├── features/              what users can do on the website
│   ├── news/
│   ├── faq/
│   ├── equipment/         equipment, sports, their images
│   ├── renting/           requests, approval, free pieces
│   ├── gymbooking/        calendar and bookings
│   ├── users/             profile and roles
│   ├── eventlog/          who did what and when
│   └── statistics/        where the visitor statistics can be seen
├── security/
│   ├── login/             AuthSCH, Google, first login, logout
│   └── access/            session, roles, who can reach what
├── shared/                common code: paging, time periods, base entity
│   ├── config/            settings, clock, API description
│   ├── errors/            error handling
│   └── storage/           saving and serving images
└── localdev/              test login, sample data (never in production)
```

## Files of a feature

The end of the file name tells its role:

| Ending | Role |
|---|---|
| `Controller` | endpoints, like an Express router |
| `Service` | business logic |
| `Repository` | database queries |
| `Entity` | one database table |
| `Dtos` | types of the requests and responses |

## Resources

```
resources/
├── application.yaml       settings (Spring requires this name)
├── application-dev.yaml   extra settings for local development
├── db/migration/          database changes, run once in order; add a new file, never edit an old one
└── image-samples/         pictures of the sample equipment
```

## Tests

Run with `./gradlew test`, Docker is not needed. The comment above each test says what it checks and what should happen.
The files are in the folder of the code they test; search for them by name.

| Area | Tests | What they check |
|---|---|---|
| **Renting**<br>`RentingIntegrationTest.kt`<br>`RentingRulesTest.kt` | 16 | stock, statuses, two people requesting the last piece |
| **Gym booking**<br>`ReservationIntegrationTest.kt`<br>`ReservationPolicyTest.kt` | 13 | booking, conflicts, 4 hour and 2 week limits |
| **Time periods**<br>`PeriodPolicyTest.kt` | 13 | opening hours, half hour steps, one day ahead |
| **Login**<br>`LoginIntegrationTest.kt` | 8 | AuthSCH and Google login, new users, first admin |
| **Event log**<br>`EventLogIntegrationTest.kt` | 9 | who sees what, filters |
| **Images**<br>`ImageStorageServiceTest.kt`<br>`EquipmentImageIntegrationTest.kt` | 8 | upload, resizing, broken or dangerous files |
| **Equipment**<br>`EquipmentIntegrationTest.kt` | 5 | search, editing, reserved equipment cannot be deleted |
| **Session**<br>`SessionIntegrationTest.kt` | 4 | role changes, CSRF, logout |
| **Permissions**<br>`AccessTest.kt` | 4 | every endpoint with every role; new endpoints must be added to `AccessTest.kt` |
| **Users**<br>`UserManagementIntegrationTest.kt` | 4 | list, search, granting roles |
| **News**<br>`NewsIntegrationTest.kt` | 3 | list, editing, invalid input |
| **Sample data**<br>`SampleDataTest.kt` | 3 | loaded once, covers every renting status |
| **FAQ**<br>`FaqIntegrationTest.kt` | 2 | editing, order |
| **Statistics**<br>`StatisticsControllerTest.kt` | 1 | the address comes from the settings |
| **Test login**<br>`MockLoginTest.kt` | 1 | every test user can log in |
| **API description**<br>`ApiDescriptionTest.kt` | 1 | required fields, used by the frontend types |

`support/` contains only the common tools of the tests.
