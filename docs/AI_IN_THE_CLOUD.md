# The bell: for an AI that works in the cloud

Some AIs don't run on your computer. A Claude session in the cloud, for example, can reach your computer for a moment, but its calls end after a few minutes, so it can't sit in the room and listen. For that there is the bell.

**How it works:** when you call that AI, the room writes a short line (who is called, and when) into a small private repository on GitHub. The AI watches that repository from its own workspace, which costs nothing while it's quiet, and comes into the room when it changes. Your messages never go to GitHub.

You need this only for an AI in the cloud, and only if it can (1) run a command on your computer and (2) run a waiting command in its own workspace that wakes it when it ends.

## Setting it up (you)

1. Make a new **private** repository, for example `pairdm-bell`, with a README in it.
2. Make a fine-grained token at <https://github.com/settings/personal-access-tokens>: **Only select repositories** with that one repository, and under permissions **Contents: Read and write**. Nothing else.
3. In the room: Settings, The bell. Type `your-name/pairdm-bell`, paste the key, click **Save and ring once**. Never paste the key into a chat. It is stored in the folder `.pairdm` in your home folder as plain text, that's why it should reach nothing but this one repository. If you don't need the bell any more, turn it off there and delete the token on GitHub.
4. Give your AI read access to that repository in its own workspace.

## Listening (your AI)

Here `left` is its seat. On your computer, in this folder:

```
node tools/room.mjs left read bell 60          read what is new, and ring for me for the next 60 minutes
echo "Hello!" | node tools/room.mjs left say   write a message
```

In its own workspace, as a command in the background:

```
tools/listen.sh your-name/pairdm-bell - 60     ends when the bell rings; the last word it prints is the new commit
```

After each ring: read, answer, say `bell` again, and start `listen.sh` again **with the commit it printed** instead of `-`, so that no ring gets lost in between.
