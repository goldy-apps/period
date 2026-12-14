# Goldy Period cloud synchronization — backend prerequisite
Project: goldy-apps-account
Collection: goldyPeriodV1/{uid}

Merge the following match block inside the EXISTING Firestore rules match /databases/{database}/documents. Do not replace existing application rules. Verify there is no broader wildcard rule granting access to these documents. Deploy using the project administrator, then test unauthenticated access, cross-account read/write denial, owner read/write success and verified email restriction with dummy test data before publishing this client.

```rules
match /goldyPeriodV1/{uid} {
  function owner() {
    return request.auth != null
      && request.auth.uid == uid
      && request.auth.token.email_verified == true;
  }
  allow get: if owner();
  allow list, delete: if false;
  allow create, update: if owner()
    && request.resource.data.keys().hasOnly(['value', 'revision', 'updatedAt'])
    && request.resource.data.value is string
    && request.resource.data.value.size() <= 800000
    && request.resource.data.revision is int
    && request.resource.data.revision > 0
    && request.resource.data.updatedAt == request.time;
}
```
