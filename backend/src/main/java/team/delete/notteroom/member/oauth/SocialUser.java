package team.delete.notteroom.member.oauth;

/** 카카오·네이버에서 받은 회원 정보. 고유번호와 닉네임만 받습니다. (M-08) */
public record SocialUser(String id, String nickname) {
}
