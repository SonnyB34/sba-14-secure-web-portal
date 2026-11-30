import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';
import User from '../models/User.js';

passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: process.env.GITHUB_CALLBACK_URL,
      scope: ['user:email'], // ask GitHub for the person's email
    },

    async (accessToken, refreshToken, profile, done) => {
      try {
        let user = await User.findOne({ githubId: profile.id });
        if (user) return done(null, user);

        const email =
          profile.emails?.[0]?.value ||
          `${profile.username}@users.noreply.github.com`;

        user = await User.findOne({ email: email.toLowerCase() });
        if (user) {
          user.githubId = profile.id;

          await user.save();
          return done(null, user);
        }

        user = await User.create({
          username: profile.username,
          email,
          githubId: profile.id,
        });
        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    },
  ),
);

export default passport;
