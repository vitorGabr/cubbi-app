# Platform-independent contracts

`api-surface.json` is an inventory of API method/path combinations observed in the original Expo client, plus the Better Auth and assistant endpoints audited against their existing client code. It is not a replacement OpenAPI specification and does not authorize changes to the server. Consult the cited source for request and response bodies, query parameters, authorization, and error handling. The `swagger.json` snapshot at the root is known to omit newer routes.

iOS (`apps/ios-native`) and future Android (`apps/android-native`) should consume the same backend contract and use common fixture semantics. Platform UI/state/database implementations remain independent. Add contract fixtures here using synthetic data only; never commit real accounts, signed links, authentication cookies, API secrets or personal inventory. Changes to API behavior need backend confirmation and cross-platform compatibility tests.
