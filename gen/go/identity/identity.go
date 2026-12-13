// AUTO-GENERATED FROM contracts/thrift/identity.thrift — DO NOT EDIT
package identitycontract

type UserStatus string
const (
	UserStatus_ACTIVE UserStatus = "ACTIVE"
	UserStatus_INACTIVE UserStatus = "INACTIVE"
	UserStatus_SUSPENDED UserStatus = "SUSPENDED"
)

type Role struct {
	Id string `json:"id"`
	Name string `json:"name"`
	Description string `json:"description"`
	CreatedAt string `json:"createdAt"`
}

type User struct {
	Id string `json:"id"`
	Username string `json:"username"`
	FirstName string `json:"firstName"`
	LastName string `json:"lastName"`
	Email string `json:"email"`
	RoleId string `json:"roleId"`
	RoleName string `json:"roleName"`
	OfficeId string `json:"officeId"`
	Status string `json:"status"`
	LastLogin string `json:"lastLogin"`
	CreatedAt string `json:"createdAt"`
	UpdatedAt string `json:"updatedAt"`
}

type LoginRequest struct {
	Email string `json:"email"`
	Password string `json:"password"`
}

type AuthResponse struct {
	AccessToken string `json:"accessToken"`
	RefreshToken string `json:"refreshToken"`
	User string `json:"user"`
}
