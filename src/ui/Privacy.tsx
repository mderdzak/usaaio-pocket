import { go } from './app-state'
import { Page } from './bits'

export function Privacy({ onBack }: { onBack?: () => void }) {
  return (
    <Page title="Privacy" back={onBack ? undefined : 'settings'}>
      <div className="card prose">
        <h2>What is saved</h2>
        <ul className="bul">
          <li><b>Your username.</b> It is your login name. No email, real name, birthday, school or phone number is asked for.</li>
          <li><b>Your password, scrambled.</b> Supabase, the service that runs the accounts, stores only a one way hash. Nobody can read it, and the app never keeps it.</li>
          <li><b>A hash of your recovery code.</b> It lets you reset a forgotten password. The code itself is not stored.</li>
          <li><b>Your practice.</b> Each answer with its question, time taken, and whether you used help or guessed, plus Daily Set results, streak and settings. This is how your levels, reviews and history work on every device.</li>
        </ul>
        <h2>Who can see it</h2>
        <p>Only you, inside the app. There are no profiles, leaderboards, ads or tracking. The person who runs this app's Supabase project could see usernames and practice data there, but not your password.</p>
        <p>As with any website, Supabase and GitHub Pages, which delivers the app, handle your internet address and may keep it in short term server logs for security.</p>
        <h2>On your device</h2>
        <p>A copy is kept on this device so the app works offline. Logging out removes it.</p>
        <h2>Your choices</h2>
        <p>In Settings you can download your data, reset your progress, or delete your account. Deleting removes your login and all saved data from the live database right away. Backups at Supabase, if there are any, expire on their own schedule.</p>
        <p>If you type personal details into your username, they are saved as part of it, so please do not. You must be 13 or older to use this app.</p>
      </div>
      {onBack ? <button className="btn primary" onClick={onBack}>Back</button> : <button className="btn" onClick={() => go('settings')}>Back to Settings</button>}
    </Page>
  )
}
