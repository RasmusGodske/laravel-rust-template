use serde::{Deserialize, Serialize};

use super::{ActorId, Performer, Principal};

/// Every action receives one of these, never a user. Built in one place per request, by the
/// authentication module's extractor.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub struct Actor {
    pub principal: Principal,
    pub performer: Performer,
}

impl Actor {
    /// A person acting for themselves.
    pub fn user(id: ActorId) -> Self {
        Self {
            principal: Principal::User(id),
            performer: Performer::User(id),
        }
    }

    pub fn service_account(id: ActorId) -> Self {
        Self {
            principal: Principal::ServiceAccount(id),
            performer: Performer::ServiceAccount(id),
        }
    }

    /// A token acting with the access of the user who made it.
    pub fn api_token_of_user(token: ActorId, user: ActorId) -> Self {
        Self {
            principal: Principal::User(user),
            performer: Performer::ApiToken(token),
        }
    }

    /// A token of a service account: the account is the principal.
    pub fn api_token_of_service_account(token: ActorId, account: ActorId) -> Self {
        Self {
            principal: Principal::ServiceAccount(account),
            performer: Performer::ApiToken(token),
        }
    }

    pub fn anonymous() -> Self {
        Self {
            principal: Principal::Anonymous,
            performer: Performer::Anonymous,
        }
    }

    /// The user this actor acts for, if it acts for one.
    pub fn user_id(&self) -> Option<ActorId> {
        match self.principal {
            Principal::User(id) => Some(id),
            _ => None,
        }
    }
}
