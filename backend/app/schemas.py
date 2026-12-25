from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, EmailStr, Field

Role = Literal['admin', 'team_leader', 'staff', 'citizen']
District = Literal['Karachi Central', 'Karachi East', 'Karachi South', 'Karachi West', 'Korangi', 'Malir', 'Keamari']
ComplaintStatus = Literal['submitted', 'under_review', 'more_information_required', 'approved', 'in_progress', 'escalated', 'rejected', 'resolved', 'closed']
TaskStatus = Literal['available', 'assigned', 'claimed', 'in_progress', 'verification_pending', 'rework_required', 'verified', 'closed']


class ApiModel(BaseModel):
    model_config = ConfigDict(populate_by_name=True)


class UserProfile(ApiModel):
    uid: str
    public_code: str | None = None
    name: str
    email: EmailStr
    phone: str = ''
    role: Role
    district: str | None = None
    city: str = 'Karachi'
    area: str = ''
    address: str = ''
    status: Literal['active', 'pending', 'suspended']
    email_verified: bool = False
    photo_path: str | None = None


class CitizenRegistration(ApiModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(min_length=7, max_length=24)
    city: str = Field(min_length=2, max_length=80)
    # Citizens may select a supported Karachi district or supply a district under Other.
    district: str = Field(min_length=2, max_length=100)
    area: str = Field(min_length=2, max_length=100)
    address: str = Field(min_length=5, max_length=240)
    photo_path: str | None = None


class ProfileUpdate(ApiModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    phone: str | None = Field(default=None, max_length=24)
    city: str | None = Field(default=None, min_length=2, max_length=80)
    district: str | None = Field(default=None, min_length=2, max_length=100)
    area: str | None = Field(default=None, max_length=100)
    address: str | None = Field(default=None, max_length=240)
    photo_path: str | None = Field(default=None, max_length=100)


class AccountRequestCreate(ApiModel):
    requested_role: Literal['team_leader', 'staff']
    requested_district: District
    phone: str = Field(min_length=7, max_length=24)
    area: str = Field(min_length=2, max_length=100)
    experience: str = Field(default='', max_length=2000)


class AccountDecision(ApiModel):
    assigned_role: Literal['team_leader', 'staff']
    assigned_district: District
    note: str = Field(default='', max_length=1000)


class RejectRequest(ApiModel):
    reason: str = Field(min_length=3, max_length=1000)


class ComplaintCreate(ApiModel):
    title: str = Field(min_length=5, max_length=160)
    description: str = Field(min_length=10, max_length=3000)
    category: str = Field(min_length=2, max_length=60)
    district: str = Field(min_length=2, max_length=100)
    area: str = Field(min_length=2, max_length=140)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    # Required for citizens; optional for admin-created operational complaints.
    image_path: str | None = Field(default=None, max_length=500)
    priority: Literal['low', 'medium', 'high'] = 'medium'


class StatusUpdate(ApiModel):
    status: ComplaintStatus
    note: str = Field(default='', max_length=1500)


class TaskCreate(ApiModel):
    complaint_id: str
    title: str = Field(min_length=5, max_length=160)
    instructions: str = Field(default='', max_length=3000)
    district: District
    area: str = Field(min_length=2, max_length=140)
    due_at: datetime | None = None
    priority: Literal['low', 'medium', 'high'] = 'medium'
    assignee_uid: str | None = None


class TaskAssign(ApiModel):
    staff_uid: str
    due_at: datetime | None = None


class TaskStatusUpdate(ApiModel):
    status: TaskStatus
    note: str = Field(default='', max_length=1500)


class VerificationDecision(ApiModel):
    decision: Literal['verified', 'rework_required']
    note: str = Field(min_length=3, max_length=1500)


class AssistantTurn(ApiModel):
    role: Literal['user', 'assistant']
    content: str = Field(min_length=1, max_length=2000)


class AssistantChatRequest(ApiModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[AssistantTurn] = Field(default_factory=list, max_length=12)


class ContactMessage(ApiModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(default='', max_length=40)
    subject: str = Field(min_length=3, max_length=180)
    category: Literal['General Inquiry', 'Technical Support', 'Partnership Inquiry', 'Hackathon / Project Discussion', 'Feedback', 'Other'] = 'General Inquiry'
    message: str = Field(min_length=10, max_length=4000)


class SupportRequest(ApiModel):
    subject: str = Field(min_length=3, max_length=180)
    message: str = Field(min_length=10, max_length=4000)
    category: Literal['account', 'complaint', 'task', 'other'] = 'other'


class ComplaintFeedback(ApiModel):
    rating: int = Field(ge=1, le=5)
    message: str = Field(default='', max_length=1500)


class ComplaintEscalate(ApiModel):
    reason: str = Field(min_length=5, max_length=1500)


class DistrictCreate(ApiModel):
    name: str = Field(min_length=2, max_length=100)
    city: str = Field(min_length=2, max_length=100)


class InvitationCreate(ApiModel):
    email: EmailStr
    role: Literal['team_leader', 'staff']
    district: District
    full_name: str = Field(default='', max_length=100)
    note: str = Field(default='', max_length=500)


class InvitationAccept(ApiModel):
    token: str = Field(min_length=20, max_length=256)
    name: str = Field(min_length=2, max_length=100)
    phone: str = Field(min_length=7, max_length=24)
    area: str = Field(min_length=2, max_length=100)
    address: str = Field(default='', max_length=240)


class UserRoleUpdate(ApiModel):
    role: Literal['team_leader', 'staff', 'citizen']
    district: District | None = None
    note: str = Field(default='', max_length=500)


class ContactStatusUpdate(ApiModel):
    status: Literal['new', 'under_review', 'responded', 'closed', 'reviewed', 'resolved']


class SystemSettingsUpdate(ApiModel):
    allow_citizen_registration: bool | None = None
    ai_assistance_enabled: bool | None = None
    invitation_expiry_days: int | None = Field(default=None, ge=1, le=30)
    maintenance_notice: str | None = Field(default=None, max_length=500)


class ApiEnvelope(ApiModel):
    data: object | None = None
    error: object | None = None

